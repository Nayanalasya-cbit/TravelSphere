// Outfits, food, phrases and manners for one destination. Deliberately without visa rules,
// emergency numbers or health advice: a wrong AI answer there could hurt someone.
const { generateJson, InvalidAnswerError } = require("./geminiClient");
const { DIETS } = require("../utils/constants");
const { guideContentSchema } = require("../validation/schemas");

const list = (description) => ({ type: "array", description, items: { type: "string" } });

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    outfits: list("5 clothing and packing tips for the weather and local customs"),
    dishes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          description: { type: "string", description: "Under 110 characters" },
          diets: {
            type: "array",
            description: "Every diet this dish normally suits",
            items: { type: "string", format: "enum", enum: DIETS },
          },
          where: { type: "string", format: "enum", enum: ["street", "restaurant", "either"] },
          price: { type: "string", description: "Typical price in local currency, such as: ₹80-150" },
        },
        required: ["name", "description", "diets", "where", "price"],
      },
    },
    language: { type: "string", description: "Main local language or languages" },
    phrases: {
      type: "array",
      items: {
        type: "object",
        properties: {
          meaning: { type: "string", description: "In English" },
          local: { type: "string", description: "In the local script" },
          pronunciation: { type: "string", description: "Simple English spelling of the sound" },
        },
        required: ["meaning", "local", "pronunciation"],
      },
    },
    etiquette: list("4 local customs, including tipping and temple or church manners"),
    transport: list("4 ways to get around, with typical fares in local currency"),
  },
  required: ["outfits", "dishes", "language", "phrases", "etiquette", "transport"],
};

const createGuide = ({ destination, month, weather }) => {
  const when = month
    ? `in ${new Date(2000, month - 1, 1).toLocaleString("en", { month: "long" })}`
    : "in the usual travel season";
  const usualWeather = weather
    ? `\nUsual weather then: days about ${weather.high}°C, nights about ${weather.low}°C, about ${weather.rainyDays} rainy days in the month. The outfits must suit this.\n`
    : "";

  return generateJson({
    prompt: `Write a short local guide for a visitor to ${destination} ${when}.
${usualWeather}
Rules:
- 8 to 10 local dishes. Include vegetarian and vegan ones.
- diets: "veg" has no meat, fish or egg. "vegan" also has no dairy or honey, and is always "veg" too. "non-veg" contains meat, fish or egg. "halal" only if it is normally prepared halal there.
- 8 phrases a visitor really needs: hello, thank you, how much, too expensive, vegetarian food, water, where is, help.
- Do not mention visas, emergency numbers, vaccines or medical advice.`,
    schema: RESPONSE_SCHEMA,
    parse: (json) => {
      const { success, data, error } = guideContentSchema.safeParse(json);
      if (!success) {
        const { path, message } = error.issues[0];
        throw new InvalidAnswerError(`${path.join(".")}: ${message}`);
      }
      return data;
    },
  });
};

module.exports = { createGuide };
