const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { createClimate, fetchClimate, summarizeMonths, findBestMonths } = require("../services/climate");

const originalFetch = globalThis.fetch;
const originalConsoleError = console.error;
afterEach(() => {
  globalThis.fetch = originalFetch;
  console.error = originalConsoleError;
});

// One year where every day of a month has the same weather. rainy(month) = rainy days in it.
const year = ({ high, rainy }) => {
  const daily = { time: [], temperature_2m_max: [], temperature_2m_min: [], precipitation_sum: [] };
  for (let month = 1; month <= 12; month += 1) {
    for (let day = 1; day <= 28; day += 1) {
      daily.time.push(`2025-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
      daily.temperature_2m_max.push(high(month));
      daily.temperature_2m_min.push(high(month) - 8);
      daily.precipitation_sum.push(day <= rainy(month) ? 20 : 0.3);
    }
  }
  return daily;
};
const KERALA = { high: (m) => (m >= 3 && m <= 5 ? 34 : 30), rainy: (m) => (m >= 6 && m <= 10 ? 21 : 2) };

const memoryCache = () => {
  const saved = new Map();
  return { getMany: async () => saved, set: async (key, value) => saved.set(key, value), saved };
};

test("summarises days into months and picks the dry, mild ones", () => {
  const months = summarizeMonths(year(KERALA));
  assert.deepEqual(months[0], { month: 1, high: 30, low: 22, rainyDays: 2 });
  assert.equal(months[6].rainyDays, 23); // 21 of 28 days, as part of a 30-day month
  assert.deepEqual(findBestMonths(months), [1, 2, 11, 12]);
});

test("skips gaps, and rejects records with a whole month missing", () => {
  const daily = year(KERALA);
  daily.temperature_2m_max[0] = null;
  assert.equal(summarizeMonths(daily)[0].high, 30);

  const short = Object.fromEntries(Object.entries(daily).map(([k, v]) => [k, v.slice(0, 300)]));
  assert.throws(() => summarizeMonths(short));
});

test("a cold place still gets a best time", () => {
  const months = summarizeMonths(year({ high: (m) => (m === 7 ? 12 : -5), rainy: () => 0 }));
  assert.deepEqual(findBestMonths(months), [7]);
});

test("asks for five whole years", async () => {
  let asked;
  globalThis.fetch = async (url) => {
    asked = new URL(url).searchParams;
    return new Response(JSON.stringify({ daily: year(KERALA) }));
  };
  await fetchClimate({ lat: 10, lon: 76 }, 2026);
  assert.equal(asked.get("start_date"), "2021-01-01");
  assert.equal(asked.get("end_date"), "2025-12-31");
});

test("saves the answer, and explains problems", async () => {
  console.error = () => {};
  const cache = memoryCache();
  let calls = 0;
  const load = async () => {
    calls += 1;
    return { months: [], bestMonths: [] };
  };
  const { getClimate } = createClimate({ cache, load, locateDestination: async () => ({ lat: 1, lon: 1 }) });
  await getClimate("Goa");
  await getClimate("goa");
  assert.equal(calls, 1);

  const failing = (locateDestination) =>
    createClimate({
      cache: memoryCache(),
      locateDestination,
      load: async () => {
        throw new Error("down");
      },
    }).getClimate("X");
  await assert.rejects(failing(async () => null), { status: 422 });
  await assert.rejects(failing(async () => undefined), { status: 502 });
  await assert.rejects(failing(async () => ({ lat: 1, lon: 1 })), { status: 502 });
});
