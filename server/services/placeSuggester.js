const { generateJson, InvalidAnswerError } = require("./geminiClient");
const { CATEGORIES } = require("../utils/constants");
const { suggestedPlaceSchema } = require("../validation/schemas");

// Ask for more places than a plan needs, so the optimizer has a real choice.
const PLACES_PER_DAY = 4;
const MIN_PLACES = 8;
const MAX_PLACES = 40; // each one may need a map lookup, at one per second

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    places: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "Name exactly as shown on a map" },
          category: { type: "string", format: "enum", enum: CATEGORIES },
          priority: { type: "integer", description: "5 = must see, 1 = optional" },
          durationMinutes: { type: "integer" },
          estimatedCost: { type: "number" },
          notes: { type: "string", description: "One practical tip, under 150 characters" },
        },
        required: ["name", "category", "priority", "durationMinutes", "estimatedCost", "notes"],
      },
    },
  },
  required: ["places"],
};

const buildPrompt = ({ destination, budget, currency, days }, count) =>
  `Suggest ${count} places for one traveller visiting ${destination} for ${days} day(s).

Total budget: ${budget} ${currency}

Rules:
- Only real places that can be found on a map, in or near the destination.
- Use the common map name, such as "Basilica of Bom Jesus". No descriptions, no areas in brackets.
- Do not repeat a place, and do not use generic names such as "local market".
- About one in four should be a place to eat (category "food").
- priority: 5 = must see, 1 = optional. Use the whole range.
- durationMinutes is time spent at the place, from 15 to 480.
- estimatedCost is in ${currency}: entry fee, food and activities there. Use 0 if it is free.
- Do not plan days or routes, and leave out hotels.`;

const parsePlaces = (json, days, count) => {
  const seen = new Set();
  const places = [];

  // One bad entry should not waste the whole answer, so keep the valid ones.
  for (const item of Array.isArray(json?.places) ? json.places : []) {
    const { success, data } = suggestedPlaceSchema.safeParse(item);
    const key = success && data.name.toLowerCase();

    if (success && !seen.has(key)) {
      seen.add(key);
      places.push(data);
    }
  }

  const needed = Math.max(days, Math.ceil(count / 2));
  if (places.length < needed) {
    throw new InvalidAnswerError(`only ${places.length} valid places, at least ${needed} needed`);
  }

  return places.slice(0, count);
};

const suggestPlaces = async (request) => {
  const count = Math.min(MAX_PLACES, Math.max(MIN_PLACES, request.days * PLACES_PER_DAY));

  return generateJson({
    prompt: buildPrompt(request, count),
    schema: RESPONSE_SCHEMA,
    parse: (json) => parsePlaces(json, request.days, count),
  });
};

module.exports = { suggestPlaces };
