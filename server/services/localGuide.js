// Packing, food, phrases and manners for one destination, written by the AI.
// Deliberately without visa rules, emergency numbers or health advice: a wrong AI answer
// there could hurt someone. Emergency numbers and plugs come from data/countries.js.
const { generateJson, InvalidAnswerError } = require("./geminiClient");
const {
  ALLERGENS,
  CUSTOM_TOPICS,
  DIETS,
  PACKING_KINDS,
} = require("../utils/constants");
const { guideContentSchema } = require("../validation/schemas");

const MIN_PHRASES = 5;

const list = (description) => ({ type: "array", description, items: { type: "string" } });
const oneOf = (values) => ({ type: "string", format: "enum", enum: values });
const objects = (properties, description) => ({
  type: "array",
  ...(description && { description }),
  items: { type: "object", properties, required: Object.keys(properties) },
});

const PROPERTIES = {
  packing: objects(
    { kind: oneOf(PACKING_KINDS), text: { type: "string", description: "Under 80 characters" } },
    "6 to 8 things to pack for the weather and local customs, one thing each"
  ),
  customs: objects(
    { topic: oneOf(CUSTOM_TOPICS), text: { type: "string" } },
    "5 local customs. Always include tipping and how to behave on local transport"
  ),
  transport: list("3 ways to get around the place, with typical fares in local currency"),
  airport: list("1 to 3 ways to get from the main airport to the centre, with time and fare"),
  sim: { type: "string", description: "One or two sentences about buying a SIM or eSIM there" },
  currency: { type: "string", description: "ISO code of the local currency, such as INR" },
  dishes: objects({
    name: { type: "string" },
    wikiTitle: {
      type: "string",
      description: "Exact title of its English Wikipedia article, or empty if there is none",
    },
    description: { type: "string", description: "Under 110 characters" },
    diets: {
      type: "array",
      description: "Every diet this dish normally suits",
      items: oneOf(DIETS),
    },
    allergens: objects(
      { name: oneOf(ALLERGENS), likelihood: oneOf(["usually", "sometimes"]) },
      "Every common allergen that is in this dish usually or sometimes"
    ),
    where: oneOf(["street", "restaurant", "either"]),
    priceMin: { type: "number", description: "For one portion, in local currency" },
    priceMax: { type: "number" },
  }),
  language: { type: "string", description: "What people there speak, most common first" },
  languageCode: { type: "string", description: "Code of the first one, such as ml-IN or en-GB" },
  phrases: objects({
    meaning: { type: "string", description: "In plain English" },
    local: { type: "string", description: "In the local script" },
    pronunciation: { type: "string", description: "Simple English spelling of the sound" },
  }),
};

const RESPONSE_SCHEMA = {
  type: "object",
  properties: PROPERTIES,
  required: Object.keys(PROPERTIES),
};

const simplify = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

// The AI can mark a dish as vegan and as containing milk. The stricter answer wins.
const fixDiets = (dish) => {
  const has = (names) => dish.allergens.some(({ name }) => names.includes(name));
  const wrong = new Set();
  if (has(["fish", "shellfish", "eggs"])) wrong.add("veg").add("vegan");
  if (has(["dairy"])) wrong.add("vegan");
  return { ...dish, diets: dish.diets.filter((diet) => !wrong.has(diet)) };
};

const parseGuide = (json) => {
  const { success, data, error } = guideContentSchema.safeParse(json);
  if (!success) {
    const { path, message } = error.issues[0];
    throw new InvalidAnswerError(`${path.join(".")}: ${message}`);
  }

  // Where English is spoken, "Hello = hello" helps nobody, so only real local words stay.
  const isEnglish = /^english\b/i.test(data.language);
  const phrases = isEnglish
    ? data.phrases
        .filter(({ meaning, local }) => simplify(meaning) !== simplify(local))
        .map((phrase) => ({ ...phrase, pronunciation: "" }))
    : data.phrases;

  if (phrases.length < MIN_PHRASES) {
    throw new InvalidAnswerError("phrases: explain at least 8 local slang and transit words");
  }
  if (!isEnglish && phrases.some(({ pronunciation }) => !pronunciation)) {
    throw new InvalidAnswerError("phrases: every phrase needs a pronunciation");
  }

  return { ...data, isEnglish, phrases, dishes: data.dishes.map(fixDiets) };
};

// currency: the local one when it is known, so prices are never in a currency the AI chose.
const createGuide = async ({ destination, month, weather, currency }) => {
  const when = month
    ? `in ${new Date(2000, month - 1, 1).toLocaleString("en", { month: "long" })}`
    : "in the usual travel season";
  const usualWeather = weather
    ? `\nUsual weather then: days about ${weather.high}°C, nights about ${weather.low}°C, about ${weather.rainyDays} rainy days in the month. The packing list must suit this.\n`
    : "";

  const guide = await generateJson({
    prompt: `Write a short local guide for a visitor to ${destination} ${when}.
${usualWeather}
Rules:
- 8 to 10 local dishes. Include vegetarian and vegan ones.${currency ? `\n- All prices are in ${currency}.` : ""}
- diets: "veg" has no meat, fish or egg. "vegan" also has no dairy or honey, and is always "veg" too. "non-veg" contains meat, fish or egg. "halal" only if it is normally prepared halal there.
- If people there mostly do not speak English: 8 phrases a visitor really needs, such as hello, thank you, how much, too expensive, vegetarian food, water, where is, help.
- If people there mostly speak English: language starts with "English", and phrases are 8 to 10 local slang and public transport words. local = the word, meaning = what it means in plain English, pronunciation = empty. Never list ordinary English such as hello or thank you.
- Do not mention visas, emergency numbers, vaccines or medical advice.`,
    schema: RESPONSE_SCHEMA,
    parse: parseGuide,
  });

  return currency ? { ...guide, currency } : guide;
};

module.exports = { createGuide };
