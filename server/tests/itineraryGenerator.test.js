// Run with: npm test   (no database, network or API key needed)
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { generateItinerary } = require("../services/itineraryGenerator");

const REQUEST = { destination: "Goa", budget: 20000, currency: "INR", days: 2 };
const stop = (changes) => ({
  name: "Fort Aguada",
  category: "sight",
  durationMinutes: 90,
  estimatedCost: 50,
  notes: "Go early",
  ...changes,
});
const plan = (dayCount, changes) => ({
  days: Array.from({ length: dayCount }, () => ({ title: "North Goa", stops: [stop(changes)] })),
});

const originalFetch = globalThis.fetch;
const originalConsoleError = console.error;
let prompts;

// Each entry answers one Gemini call: a number is an HTTP error, anything else is the answer.
const fakeGemini = (...answers) => {
  globalThis.fetch = async (url, options) => {
    prompts.push(JSON.parse(options.body).contents[0].parts[0].text);
    const answer = answers.shift();
    if (typeof answer === "number") {
      return new Response(JSON.stringify({ error: { message: "failed" } }), { status: answer });
    }
    const text = typeof answer === "string" ? answer : JSON.stringify(answer);
    return new Response(
      JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: "STOP" }] })
    );
  };
};

beforeEach(() => {
  prompts = [];
  process.env.GEMINI_API_KEY = "test-key";
  console.error = () => {};
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  console.error = originalConsoleError;
});

test("returns a valid plan after one call", async () => {
  fakeGemini(plan(2));
  assert.deepEqual(await generateItinerary(REQUEST), plan(2));
  assert.equal(prompts.length, 1);
});

test("retries a wrong day count and tells the model what was wrong", async () => {
  fakeGemini(plan(1), plan(2));
  assert.equal((await generateItinerary(REQUEST)).days.length, 2);
  assert.match(prompts[1], /expected 2 days but got 1/);
});

for (const [name, answer] of [
  ["cut-off JSON", '{"days":[{"title":'],
  ["negative cost", plan(2, { estimatedCost: -1 })],
  ["unknown category", plan(2, { category: "nightlife" })],
  ["a day over 14 hours", { days: [{ title: "Long", stops: [stop({ durationMinutes: 700 }), stop({ durationMinutes: 700 })] }, plan(1).days[0]] }],
  ["a day with no stops", { days: [{ title: "Empty", stops: [] }, plan(1).days[0]] }],
]) {
  test(`gives 502 after two answers with ${name}`, async () => {
    fakeGemini(answer, answer);
    await assert.rejects(generateItinerary(REQUEST), { status: 502 });
    assert.equal(prompts.length, 2);
  });
}

test("retries a 503 once", async () => {
  fakeGemini(503, plan(2));
  assert.equal((await generateItinerary(REQUEST)).days.length, 2);
});

test("gives 503 when the quota is used up", async () => {
  fakeGemini(429, 429);
  await assert.rejects(generateItinerary(REQUEST), { status: 503 });
});

test("does not retry a rejected request", async () => {
  fakeGemini(400);
  await assert.rejects(generateItinerary(REQUEST), { status: 502 });
  assert.equal(prompts.length, 1);
});
