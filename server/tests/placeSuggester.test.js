const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { suggestPlaces } = require("../services/placeSuggester");
const { place, fakeGemini } = require("./helpers");

const REQUEST = { destination: "Goa", budget: 20000, currency: "INR", days: 2 };
const answer = (count) => ({
  places: Array.from({ length: count }, (_, i) => place(`Place ${i}`)),
});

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

test("returns valid places after one call", async () => {
  const prompts = fakeGemini([answer(8)]);
  assert.equal((await suggestPlaces(REQUEST)).length, 8);
  assert.equal(prompts.length, 1);
});

test("drops bad and repeated entries but keeps the rest", async () => {
  const mixed = answer(6);
  mixed.places.push(place("PLACE 0"), place("Bad", { estimatedCost: -5 }), place("X", { category: "x" }));
  fakeGemini([mixed]);
  assert.equal((await suggestPlaces(REQUEST)).length, 6);
});

test("retries when too few places are valid, and says why", async () => {
  const prompts = fakeGemini([answer(1), answer(8)]);
  assert.equal((await suggestPlaces(REQUEST)).length, 8);
  assert.match(prompts[1], /only 1 valid places/);
});

test("gives 502 after two broken answers", async () => {
  fakeGemini(['{"places":[{', '{"places":[{']);
  await assert.rejects(suggestPlaces(REQUEST), { status: 502 });
});

test("retries a 503 once", async () => {
  fakeGemini([503, answer(8)]);
  assert.equal((await suggestPlaces(REQUEST)).length, 8);
});

test("gives 503 when the quota is used up", async () => {
  fakeGemini([429, 429]);
  await assert.rejects(suggestPlaces(REQUEST), { status: 503 });
});

test("does not retry a rejected request", async () => {
  const prompts = fakeGemini([400]);
  await assert.rejects(suggestPlaces(REQUEST), { status: 502 });
  assert.equal(prompts.length, 1);
});
