// Asks the AI for typical prices. There is no free source of live fares and hotel
// prices, so these are estimates. The AI never adds anything up: see tripCalculator.js.
const { generateJson, InvalidAnswerError } = require("./geminiClient");
const { costProfileSchema, suggestedDestinationSchema } = require("../validation/schemas");

const SUGGESTION_COUNT = 12;
const MIN_SUGGESTIONS = 4;

const levels = (description) => ({
  type: "object",
  description,
  properties: {
    budget: { type: "number" },
    standard: { type: "number" },
    luxury: { type: "number" },
  },
  required: ["budget", "standard", "luxury"],
});

const COSTS = {
  transport: levels("Return journey for one person, by the usual way to travel"),
  stay: levels("One double room for one night"),
  food: levels("All meals for one person for one day"),
  localTransport: levels("Getting around for one person for one day"),
  activities: levels("Tickets and activities for one person for one day"),
};
const COST_NAMES = Object.keys(COSTS);

const PROFILE_SCHEMA = {
  type: "object",
  properties: {
    ...COSTS,
    transportMode: { type: "string", description: "Such as: train, or flight" },
    offSeason: {
      type: "object",
      properties: {
        months: { type: "array", items: { type: "integer" }, description: "Cheapest months, 1-12" },
        savingPercent: {
          type: "integer",
          description: "How much less journey and room cost then, 0 to 60",
        },
      },
      required: ["months", "savingPercent"],
    },
    nearby: {
      type: "array",
      description: "Up to 3 cheaper places to stay instead, near the destination",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          dailyCostPercent: {
            type: "integer",
            description: "Daily costs there, as a percent of the destination, 30 to 95",
          },
          reason: { type: "string", description: "Why it is a good swap, under 100 characters" },
        },
        required: ["name", "dailyCostPercent", "reason"],
      },
    },
  },
  required: [...COST_NAMES, "transportMode", "offSeason", "nearby"],
};

const SUGGESTIONS_SCHEMA = {
  type: "object",
  properties: {
    destinations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "City or region and country: Jaipur, India" },
          reason: { type: "string", description: "Why go in this month, under 120 characters" },
          ...COSTS,
        },
        required: ["name", "reason", ...COST_NAMES],
      },
    },
  },
  required: ["destinations"],
};

const monthName = (month) =>
  month ? new Date(2000, month - 1, 1).toLocaleString("en", { month: "long" }) : "an average month";

const PRICE_RULES = `- "budget" is the cheapest realistic choice: hostel or basic room, street food, bus or train.
- "standard" is a comfortable mid-range trip. "luxury" is high-end.
- Use typical real prices. Do not lower them to make a trip look affordable.
- Do not add anything up.`;

const describeIssue = (error) => {
  const { path, message } = error.issues[0];
  return `${path.join(".")}: ${message}`;
};

// -> a cost profile, see tripCalculator.js
const estimateCosts = ({ origin, destination, currency, month }) =>
  generateJson({
    prompt: `Give typical travel prices for ${destination}, travelling from ${origin} in ${monthName(month)}.
All amounts are in ${currency}.

Rules:
${PRICE_RULES}
- If the destination is in or next to the starting place, the journey costs little or nothing.`,
    schema: PROFILE_SCHEMA,
    parse: (json) => {
      const { success, data, error } = costProfileSchema.safeParse(json);
      if (!success) throw new InvalidAnswerError(describeIssue(error));
      return data;
    },
  });

// -> [{ name, reason, profile }]
const suggestDestinations = ({ origin, budget, currency, days, travellers, month }) =>
  generateJson({
    prompt: `Suggest ${SUGGESTION_COUNT} destinations for ${travellers} traveller(s) starting from ${origin}, for ${days} day(s) in ${monthName(month)}.
The total budget for everyone is ${budget} ${currency}. All amounts are in ${currency}.

Rules:
- Pick places that are good to visit at that time and sensible for that many days.
- Most should fit the budget. Include a few that may be slightly too expensive.
- Mix nearby and further places, and different kinds of trips.
${PRICE_RULES}`,
    schema: SUGGESTIONS_SCHEMA,
    parse: (json) => {
      // One bad entry should not waste the whole answer.
      const places = (Array.isArray(json?.destinations) ? json.destinations : [])
        .map((item) => suggestedDestinationSchema.safeParse(item))
        .filter(({ success }) => success)
        .map(({ data: { name, reason, ...costs } }) => ({
          name,
          reason,
          profile: { ...costs, offSeason: { months: [], savingPercent: 0 }, nearby: [] },
        }));

      const unique = [...new Map(places.map((place) => [place.name.toLowerCase(), place])).values()];
      if (unique.length < MIN_SUGGESTIONS) {
        throw new InvalidAnswerError(`only ${unique.length} valid destinations`);
      }
      return unique;
    },
  });

module.exports = { estimateCosts, suggestDestinations };
