const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { createDestinationExplorer } = require("../services/destinationExplorer");
const curated = require("../data/curatedDestinations");
const { subPlaceSchema } = require("../validation/schemas");
const { fakeGemini } = require("./helpers");

const originalFetch = globalThis.fetch;
const originalConsoleError = console.error;
const subPlace = (name) => ({
  name,
  category: "nature",
  vibe: "Quiet hills",
  highlights: ["View"],
  avgDailyCost: 2000,
  recommendedDays: 2,
  bestSeason: "Oct to Mar",
  tags: ["family"],
});
const answer = { places: ["A", "B", "C", "D", "Fontainhas"].map(subPlace) };
const INDIA = { lat: 10, lon: 76 };
const photo = { url: "u", creditUrl: "c" };

const createExplorer = (changes) => {
  const saved = [];
  const explorer = createDestinationExplorer({
    store: { get: async () => null, save: async (destination) => saved.push(destination) },
    locateDestination: async () => INDIA,
    findPlaces: async () =>
      new Map([
        ["A", { lat: 10.1, lon: 76.1, photo }],
        ["Fontainhas", { lat: 17.2, lon: -25.1, photo }], // same name, other continent
        ["Munnar", { lat: 10.1, lon: 77, photo }],
      ]),
    curated,
    ...changes,
  });
  return { ...explorer, saved };
};

beforeEach(() => {
  process.env.GEMINI_API_KEY = "test-key";
  console.error = () => {};
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  console.error = originalConsoleError;
});

test("every curated place has valid data and is unique", () => {
  for (const { subPlaces } of Object.values(curated)) {
    subPlaces.forEach((place) => assert.ok(subPlaceSchema.safeParse(place).success, place.name));
    assert.equal(new Set(subPlaces.map(({ name }) => name)).size, subPlaces.length);
    assert.ok(new Set(subPlaces.map(({ category }) => category)).size >= 3);
  }
});

test("adds photos only from inside the destination, and saves the list", async () => {
  fakeGemini([answer]);
  const { explore, saved } = createExplorer();
  const { subPlaces, name, isCurated } = await explore("tamil-nadu");
  const byId = Object.fromEntries(subPlaces.map((place) => [place.id, place]));

  assert.equal(name, "Tamil Nadu");
  assert.equal(isCurated, false);
  assert.deepEqual(byId.a.photo, photo);
  assert.equal(byId.fontainhas.photo, null);
  assert.equal(saved.length, 1);
});

test("falls back to the curated list when the AI fails, without saving it", async () => {
  fakeGemini([429, 429]);
  const { explore, saved } = createExplorer();
  const { subPlaces, isCurated } = await explore("kerala");

  assert.equal(isCurated, true);
  assert.deepEqual(subPlaces.find(({ id }) => id === "munnar").photo, photo);
  assert.equal(saved.length, 0);
});

test("still shows the curated list when photos fail too", async () => {
  fakeGemini([429, 429]);
  const { explore } = createExplorer({
    findPlaces: async () => {
      throw new Error("down");
    },
  });
  assert.ok((await explore("kerala")).subPlaces.length >= 9);
});

test("reports the error for a place without a curated list", async () => {
  fakeGemini([429, 429]);
  await assert.rejects(createExplorer().explore("atlantis"), { status: 503 });
  fakeGemini([answer]);
  await assert.rejects(createExplorer({ locateDestination: async () => null }).explore("atlantis"), {
    status: 404,
  });
});

test("asking twice at once starts only one search", async () => {
  const prompts = fakeGemini([answer, answer]);
  const { explore, saved } = createExplorer();

  const [first, second] = await Promise.all([explore("goa"), explore("goa")]);
  assert.equal(prompts.length, 1);
  assert.equal(saved.length, 1);
  assert.deepEqual(first, second);

  await explore("goa"); // finished searches are not kept
  assert.equal(prompts.length, 2);
});
