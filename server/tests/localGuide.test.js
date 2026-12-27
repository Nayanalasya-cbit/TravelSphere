const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const countries = require("../data/countries");
const { createGuide } = require("../services/localGuide");
const { findDishPhotos } = require("../services/dishPhotos");
const { fetchRate } = require("../services/exchangeRates");
const { fakeGemini } = require("./helpers");

const originalFetch = globalThis.fetch;
const originalConsoleError = console.error;
beforeEach(() => {
  process.env.GEMINI_API_KEY = "test";
  console.error = () => {};
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  console.error = originalConsoleError;
});

const dish = (changes) => ({
  name: "Appam",
  wikiTitle: "Appam",
  description: "Rice pancake",
  diets: ["veg", "vegan"],
  allergens: [],
  where: "street",
  priceMin: 30,
  priceMax: 60,
  ...changes,
});
const phrase = (meaning, local, pronunciation = "x") => ({ meaning, local, pronunciation });
const WORDS = ["Hello", "Thank you", "Water", "Help", "How much?"];

const answer = (changes) => ({
  packing: ["a", "b", "c", "d"].map((text) => ({ kind: "rain", text })),
  customs: ["a", "b", "c"].map((text) => ({ topic: "tipping", text })),
  transport: ["Bus", "Taxi"],
  airport: [],
  sim: "Buy one at the airport.",
  currency: "usd",
  dishes: [dish(), dish(), dish(), dish()],
  language: "Malayalam",
  languageCode: "ml-IN",
  phrases: WORDS.map((word) => phrase(word, `${word} in Malayalam`)),
  ...changes,
});

test("the known currency replaces the one the AI chose", async () => {
  const prompts = fakeGemini([answer(), answer()]);
  assert.equal((await createGuide({ destination: "Kerala", currency: "INR" })).currency, "INR");
  assert.match(prompts[0], /prices are in INR/);
  assert.equal((await createGuide({ destination: "Kerala" })).currency, "USD");
});

test("a dish with milk or fish loses the wrong diet labels", async () => {
  const allergen = (name) => [{ name, likelihood: "sometimes" }];
  fakeGemini([
    answer({
      dishes: [
        dish(),
        dish({ allergens: allergen("dairy") }),
        dish({ allergens: allergen("fish") }),
        dish({ allergens: allergen("nuts") }),
      ],
    }),
  ]);
  const { dishes } = await createGuide({ destination: "Kerala" });
  assert.deepEqual(dishes.map(({ diets }) => diets), [["veg", "vegan"], ["veg"], [], ["veg", "vegan"]]);
});

test("where English is spoken, plain English is thrown out and asked again", async () => {
  const slang = ["Queue", "Mind the gap", "Cheers", "Tube", "Off-peak"].map((word) =>
    phrase(`Explained ${word}`, word)
  );
  const prompts = fakeGemini([
    answer({ language: "English", phrases: WORDS.map((word) => phrase(word, word, "thangk")) }),
    answer({ language: "English", phrases: [phrase("Hello", "hello!"), ...slang] }),
  ]);

  const guide = await createGuide({ destination: "London" });
  assert.equal(prompts.length, 2);
  assert.equal(guide.isEnglish, true);
  assert.deepEqual(guide.phrases.map(({ local }) => local), slang.map(({ local }) => local));
  assert.ok(guide.phrases.every(({ pronunciation }) => pronunciation === ""));
});

test("other languages need a pronunciation", async () => {
  const silent = answer({ phrases: WORDS.map((word) => phrase(word, "x", "")) });
  fakeGemini([silent, silent]);
  await assert.rejects(createGuide({ destination: "Kerala" }), { status: 502 });
});

test("dish photos need a food article and a credit on Commons", async () => {
  globalThis.fetch = async (url) => {
    const page = (title, description, pageimage) => ({
      title,
      description,
      pageimage,
      thumbnail: { source: `https://upload.wikimedia.org/${pageimage}` },
    });
    const pages =
      new URL(url).hostname === "en.wikipedia.org"
        ? [
            page("Appam", "South Indian pancake", "Appam_1.jpg"),
            page("Scone", "Village in Scotland", "Scone.jpg"),
            page("Puttu", "Steamed rice dish", "Local_only.jpg"),
          ]
        : [
            {
              title: "File:Appam 1.jpg",
              imageinfo: [
                {
                  descriptionurl: "https://commons.wikimedia.org/wiki/File:Appam_1.jpg",
                  extmetadata: { Artist: { value: "<b>Ann</b>" }, LicenseShortName: { value: "CC0" } },
                },
              ],
            },
            { title: "File:Local only.jpg", missing: true },
          ];
    return new Response(JSON.stringify({ query: { pages } }));
  };

  const photos = await findDishPhotos(["Appam", "Scone", "Puttu", "Unknown"]);
  assert.deepEqual([...photos.keys()], ["Appam"]);
  assert.equal(photos.get("Appam").author, "Ann");
});

test("rates: same currency needs no request, a missing rate is an error", async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({}));
  assert.equal(await fetchRate("INR", "INR"), 1);
  await assert.rejects(fetchRate("GBP", "INR"));
});

test("the country table is complete and well formed", () => {
  const currencies = new Set(Intl.supportedValuesOf("currency"));
  for (const [code, { currency, plugs, volts, emergency }] of Object.entries(countries)) {
    assert.match(code, /^[A-Z]{2}$/);
    assert.ok(currencies.has(currency), code);
    assert.ok(plugs.every((plug) => /^[A-O]$/.test(plug)), code);
    assert.match(volts, /V/);
    if (emergency) assert.ok(emergency.every(({ number }) => /^\d{3,5}$/.test(number)), code);
  }
});
