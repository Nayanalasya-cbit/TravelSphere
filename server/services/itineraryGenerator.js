// Knows nothing about Express, so scripts and tests can call it directly.
const {
  GoogleGenerativeAI,
  GoogleGenerativeAIAbortError,
} = require("@google/generative-ai");
const ApiError = require("../utils/ApiError");
const { CATEGORIES } = require("../utils/constants");
const { itinerarySchema } = require("../validation/schemas");

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const MAX_ATTEMPTS = 2;
const TIMEOUT_MS = 40_000; // per attempt; two attempts stay under the client's 90 s
const RETRY_DELAY_MS = 1_000;
const MAX_MINUTES_PER_DAY = 14 * 60;

// The shape Gemini must return. Zod still checks the result afterwards,
// because a schema guarantees structure, not sensible values.
const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    days: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string", description: "Short theme for the day" },
          stops: {
            type: "array",
            description: "Stops in visiting order",
            items: {
              type: "object",
              properties: {
                name: { type: "string", description: "Real, specific place name" },
                category: { type: "string", format: "enum", enum: CATEGORIES },
                durationMinutes: { type: "integer" },
                estimatedCost: { type: "number" },
                notes: { type: "string", description: "One practical tip, under 150 characters" },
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

// Raised when Gemini answered, but the plan is unusable.
class InvalidPlanError extends Error {}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isTimeout = (error) =>
  error instanceof GoogleGenerativeAIAbortError || error.name === "AbortError";

const isRetryable = (error) =>
  error instanceof InvalidPlanError || error.status === 429 || error.status >= 500;

const buildPrompt = ({ destination, budget, currency, days }, previousProblem) => {
  const stopsPerDay = days <= 7 ? "3 to 5" : "2 to 3"; // keeps long trips fast

  return `Plan a trip for one traveller.

Destination: ${destination}
Total budget: ${budget} ${currency}
Number of days: ${days}

Rules:
- Return exactly ${days} day(s), with ${stopsPerDay} stops each, in visiting order.
- Use real, specific places in or near the destination. Do not repeat a place.
- Group stops that are close together on the same day.
- durationMinutes is time spent at the stop, from 5 to 720. A day must total under 12 hours.
- estimatedCost is in ${currency}: entry fees, food and local transport for that stop. Use 0 if it is free.
- Leave out hotels and travel to the destination. All costs together must stay within the budget.
${previousProblem ? `\nYour previous answer was rejected: ${previousProblem}. Fix this.\n` : ""}`;
};

const parsePlan = (response, expectedDays) => {
  let raw;
  try {
    raw = JSON.parse(response.text()); // text() throws if the answer was blocked
  } catch {
    throw new InvalidPlanError("the answer was blocked or was not complete JSON");
  }

  const parsed = itinerarySchema.safeParse(raw);
  if (!parsed.success) {
    const { path, message } = parsed.error.issues[0];
    throw new InvalidPlanError(`${path.join(".")}: ${message}`);
  }

  const { days } = parsed.data;
  if (days.length !== expectedDays) {
    throw new InvalidPlanError(`expected ${expectedDays} days but got ${days.length}`);
  }

  days.forEach(({ stops }, index) => {
    if (stops.length === 0) throw new InvalidPlanError(`day ${index + 1} has no stops`);

    const minutes = stops.reduce((sum, stop) => sum + stop.durationMinutes, 0);
    if (minutes > MAX_MINUTES_PER_DAY) {
      throw new InvalidPlanError(`day ${index + 1} is ${minutes} minutes long`);
    }
  });

  return parsed.data;
};

// 503: temporary, worth retrying. 502: Gemini's answer or our request was bad.
const toApiError = (error) => {
  if (error instanceof InvalidPlanError) {
    return new ApiError(502, "The AI service returned an unusable plan. Please try again.");
  }
  if (isTimeout(error)) {
    return new ApiError(503, "The AI service took too long to respond. Please try again.");
  }
  if (error.status === 429) {
    return new ApiError(503, "The AI service is busy or over its quota. Please try again later.");
  }
  if (error.status === undefined || error.status >= 500) {
    return new ApiError(503, "The AI service is unavailable right now. Please try again.");
  }
  return new ApiError(502, "The AI service rejected the request. Please try again later.");
};

// request: { destination, budget, currency, days } -> { days: [{ title, stops }] }
const generateItinerary = async (request) => {
  if (!process.env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY is not set");
    throw new ApiError(503, "AI itineraries are not available right now.");
  }

  const modelName = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const model = new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel(
    {
      model: modelName,
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    },
    { timeout: TIMEOUT_MS }
  );

  let previousProblem;

  for (let attempt = 1; ; attempt += 1) {
    try {
      const result = await model.generateContent(buildPrompt(request, previousProblem));
      return parsePlan(result.response, request.days);
    } catch (error) {
      console.error(
        `Gemini attempt ${attempt} failed (model=${modelName}, status=${error.status ?? "none"}):`,
        error.message
      );
      if (attempt >= MAX_ATTEMPTS || !isRetryable(error)) throw toApiError(error);

      if (error instanceof InvalidPlanError) previousProblem = error.message;
      else await wait(RETRY_DELAY_MS);
    }
  }
};

module.exports = { generateItinerary };
