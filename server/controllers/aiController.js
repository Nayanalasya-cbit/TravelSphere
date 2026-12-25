const {
  GoogleGenerativeAI,
  GoogleGenerativeAIAbortError,
} = require("@google/generative-ai");
const ApiError = require("../utils/ApiError");

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const TIMEOUT_MS = 25_000; // per attempt
const RETRY_DELAY_MS = 1_000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isTimeout = (error) =>
  error instanceof GoogleGenerativeAIAbortError || error.name === "AbortError";

const isRetryable = (error) => error.status === 429 || error.status >= 500;

const buildPrompt = ({ destination, budget, days }) => `
Create a travel itinerary.

Destination: ${destination}
Budget: ${budget}
Days: ${days}

Give a day-by-day plan that covers exactly ${days} day(s).
`;

const generateWithRetry = async (model, prompt) => {
  try {
    return await model.generateContent(prompt);
  } catch (error) {
    if (!isRetryable(error)) throw error;
    await wait(RETRY_DELAY_MS);
    return model.generateContent(prompt);
  }
};

// 503: temporary, worth retrying. 502: Gemini rejected our request.
const toApiError = (error) => {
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

const generateItinerary = async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY is not set");
    throw new ApiError(503, "AI itineraries are not available right now.");
  }

  const modelName = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const model = new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel(
    { model: modelName },
    { timeout: TIMEOUT_MS }
  );

  let result;
  try {
    result = await generateWithRetry(model, buildPrompt(req.body));
  } catch (error) {
    console.error(
      `Gemini request failed (model=${modelName}, status=${error.status ?? "none"}):`,
      error.message
    );
    throw toApiError(error);
  }

  // text() throws when the response was blocked, for example by a safety filter.
  let itinerary = "";
  try {
    itinerary = result.response.text().trim();
  } catch (error) {
    console.error("Gemini response was blocked:", error.message);
  }
  if (!itinerary) {
    throw new ApiError(502, "The AI service returned an empty plan. Please try again.");
  }

  res.status(200).json({ itinerary });
};

module.exports = {
  generateItinerary,
};
