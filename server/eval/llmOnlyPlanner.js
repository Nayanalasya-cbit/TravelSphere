// The baseline: the AI plans the whole trip alone, as TravelSphere did before
// the optimizer. Only used by the evaluation.
const { generateJson, InvalidAnswerError } = require("../services/geminiClient");
const { CATEGORIES } = require("../utils/constants");
const { itinerarySchema } = require("../validation/schemas");

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    days: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          stops: {
            type: "array",
            description: "Stops in visiting order",
            items: {
              type: "object",
              properties: {
                name: { type: "string", description: "Name exactly as shown on a map" },
                category: { type: "string", format: "enum", enum: CATEGORIES },
                durationMinutes: { type: "integer" },
                estimatedCost: { type: "number" },
                notes: { type: "string", description: "One tip, under 150 characters" },
              },
              required: ["name", "category", "durationMinutes", "estimatedCost", "notes"],
            },
          },
        },
        required: ["title", "stops"],
      },
    },
  },
  required: ["days"],
};

const planWithLlmOnly = ({ destination, budget, currency, days }) =>
  generateJson({
    prompt: `Plan a trip for one traveller.

Destination: ${destination}
Total budget: ${budget} ${currency}
Number of days: ${days}

Rules:
- Return exactly ${days} day(s), with 3 to 5 stops each, in visiting order.
- Only real places that can be found on a map. Use the common map name. Do not repeat a place.
- Group stops that are close together on the same day, and order them to keep travel short.
- durationMinutes is time spent at the stop, from 15 to 480. A day, with travel, must stay under 10 hours.
- estimatedCost is in ${currency}: entry fees, food and activities. Use 0 if it is free.
- Leave out hotels. All costs together must stay within the budget.`,
    schema: RESPONSE_SCHEMA,
    parse: (json) => {
      const { success, data, error } = itinerarySchema.safeParse(json);
      if (!success) throw new InvalidAnswerError(error.issues[0].message);
      if (data.days.length !== days) {
        throw new InvalidAnswerError(`expected ${days} days but got ${data.days.length}`);
      }
      return data;
    },
  });

module.exports = { planWithLlmOnly };
