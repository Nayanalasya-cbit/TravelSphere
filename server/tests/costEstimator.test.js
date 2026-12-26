const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { estimateCosts, suggestDestinations } = require("../services/costEstimator");
const { fakeGemini } = require("./helpers");

const levels = (budget, standard, luxury) => ({ budget, standard, luxury });
const costs = {
  transport: levels(1000, 3000, 9000),
  stay: levels(500, 2000, 8000),
  food: levels(300, 800, 2500),
  localTransport: levels(100, 300, 1000),
  activities: levels(100, 400, 1500),
};
const profile = {
  ...costs,
  transportMode: "train",
  offSeason: { months: [6], savingPercent: 20 },
  nearby: [],
};
const REQUEST = { origin: "Hyderabad", destination: "Goa", currency: "INR", month: 12 };

const originalFetch = globalThis.fetch;
const originalConsoleError = console.error;
beforeEach(() => {
  process.env.GEMINI_API_KEY = "test-key";
  console.error = () => {};
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  console.error = originalConsoleError;
});

test("rejects prices where cheap costs more than comfortable, and retries", async () => {
  const prompts = fakeGemini([{ ...profile, stay: levels(9000, 2000, 8000) }, profile]);
  assert.deepEqual(await estimateCosts(REQUEST), profile);
  assert.match(prompts[1], /budget must be the lowest amount/);
});

test("keeps valid suggestions, drops broken and repeated ones", async () => {
  const place = (name) => ({ name, reason: "Good weather", ...costs });
  fakeGemini([
    {
      destinations: [
        ...["Goa", "Hampi", "Ooty", "Puri", "GOA"].map(place),
        { ...place("Broken"), food: { budget: -5 } },
      ],
    },
  ]);
  const places = await suggestDestinations({ ...REQUEST, budget: 1, days: 3, travellers: 1 });
  assert.equal(places.length, 4);
});
