const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { createGeocoder } = require("../services/geocoder");

const originalFetch = globalThis.fetch;
const originalConsoleError = console.error;
const CENTER = { lat: 15.4, lon: 73.9 };
const HIT = { lat: "15.55", lon: "73.75", osm_type: "node", osm_id: 1 };

let store;
let urls;
const cache = {
  getMany: async (keys) => new Map(keys.filter((k) => store.has(k)).map((k) => [k, store.get(k)])),
  set: async (key, result) => store.set(key, result),
};

const fakeMap = (reply) => {
  globalThis.fetch = async (url, options) => {
    urls.push({ url, options });
    const body = reply(url.searchParams.get("q"));
    return typeof body === "number"
      ? new Response("", { status: body })
      : new Response(JSON.stringify(body));
  };
};

beforeEach(() => {
  store = new Map();
  urls = [];
  console.error = () => {};
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  console.error = originalConsoleError;
});

test("finds places, reports missing ones, and never asks twice", async () => {
  fakeMap((q) => (q === "baga beach" ? [HIT] : []));
  const geocoder = createGeocoder({ cache, intervalMs: 0 });
  const names = ["Baga Beach (North Goa)", "Made Up Place"];

  for (let i = 0; i < 2; i += 1) {
    const results = await geocoder.locatePlaces("Goa", CENTER, names, 1000);
    assert.deepEqual(results.get(names[0]).location, { lat: 15.55, lon: 73.75 });
    assert.equal(results.get(names[1]).status, "not_found");
  }
  assert.equal(urls.length, 2);
});

test("identifies the app and searches only near the destination", async () => {
  fakeMap(() => [HIT]);
  await createGeocoder({ cache, intervalMs: 0 }).locatePlaces("Goa", CENTER, ["A"], 1000);
  assert.match(urls[0].options.headers["User-Agent"], /^TravelSphere/);
  assert.equal(urls[0].url.searchParams.get("bounded"), "1");
  assert.ok(urls[0].url.searchParams.get("viewbox"));
});

test("stops asking after two failures and does not cache them", async () => {
  fakeMap(() => 503);
  const results = await createGeocoder({ cache, intervalMs: 0 }).locatePlaces(
    "Goa",
    CENTER,
    ["A", "B", "C", "D"],
    1000
  );
  assert.equal(urls.length, 2);
  assert.equal(results.get("D").status, "not_checked");
  assert.equal(store.size, 0);
});

test("spaces out requests, even for parallel users", async () => {
  const times = [];
  fakeMap(() => {
    times.push(Date.now());
    return [HIT];
  });
  const geocoder = createGeocoder({ cache, intervalMs: 50 });
  await Promise.all([
    geocoder.locatePlaces("Goa", CENTER, ["A", "B"], 5000),
    geocoder.locatePlaces("Delhi", CENTER, ["C", "D"], 5000),
  ]);
  assert.equal(times.length, 4);
  times.slice(1).forEach((time, i) => assert.ok(time - times[i] >= 45));
});

test("tells 'not on the map' apart from 'could not check'", async () => {
  const geocoder = createGeocoder({ cache, intervalMs: 0 });
  fakeMap(() => []);
  assert.equal(await geocoder.locateDestination("Nowhere"), null);
  fakeMap(() => 503);
  assert.equal(await geocoder.locateDestination("Goa"), undefined);
});

test("uses the fast lookup first and asks the map only for the rest", async () => {
  fakeMap(() => [HIT]);
  const geocoder = createGeocoder({
    cache,
    intervalMs: 0,
    findCoordinates: async () =>
      new Map([
        ["Fort Aguada", { lat: 15.49, lon: 73.76, title: "Fort Aguada" }],
        ["Fontainhas", { lat: 17.19, lon: -25.1, title: "Fontainhas" }], // another country
        ["Goa Food", { lat: 15.4, lon: 73.9, title: "Goa" }], // the destination itself
      ]),
  });
  const names = ["Fort Aguada", "Fontainhas", "Goa Food"];
  const results = await geocoder.locatePlaces("Goa, India", CENTER, names, 1000);

  assert.deepEqual(results.get("Fort Aguada").location, { lat: 15.49, lon: 73.76 });
  assert.deepEqual(
    urls.map(({ url }) => url.searchParams.get("q")),
    ["fontainhas", "goa food"]
  );
});

test("still works when the fast lookup fails", async () => {
  fakeMap(() => [HIT]);
  const geocoder = createGeocoder({
    cache,
    intervalMs: 0,
    findCoordinates: async () => {
      throw new Error("down");
    },
  });
  const results = await geocoder.locatePlaces("Goa", CENTER, ["A"], 1000);
  assert.equal(results.get("A").status, "found");
});
