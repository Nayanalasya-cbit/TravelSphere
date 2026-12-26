// One place for Gemini calls: timeout, retry, validation and error mapping.
const {
  GoogleGenerativeAI,
  GoogleGenerativeAIAbortError,
} = require("@google/generative-ai");
const ApiError = require("../utils/ApiError");

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const MAX_ATTEMPTS = 2;
const TIMEOUT_MS = 40_000; // per attempt
const RETRY_DELAY_MS = 1_000;

// Raised when Gemini answered, but the answer is unusable.
class InvalidAnswerError extends Error {}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const getModelName = () => process.env.GEMINI_MODEL || DEFAULT_MODEL;

const isTimeout = (error) =>
  error instanceof GoogleGenerativeAIAbortError || error.name === "AbortError";

const isRetryable = (error) =>
  error instanceof InvalidAnswerError || error.status === 429 || error.status >= 500;

// 503: temporary, worth retrying. 502: Gemini's answer or our request was bad.
const toApiError = (error) => {
  if (error instanceof InvalidAnswerError) {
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

const readJson = (response) => {
  try {
    return JSON.parse(response.text()); // text() throws if the answer was blocked
  } catch {
    throw new InvalidAnswerError("the answer was blocked or was not complete JSON");
  }
};

// parse(json) returns the checked answer or throws InvalidAnswerError. On a bad
// answer, the reason is added to the second prompt so the model can fix it.
const generateJson = async ({ prompt, schema, parse }) => {
  if (!process.env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY is not set");
    throw new ApiError(503, "AI itineraries are not available right now.");
  }

  const model = new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel(
    {
      model: getModelName(),
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    },
    { timeout: TIMEOUT_MS }
  );

  let fullPrompt = prompt;

  for (let attempt = 1; ; attempt += 1) {
    try {
      const result = await model.generateContent(fullPrompt);
      return parse(readJson(result.response));
    } catch (error) {
      console.error(
        `Gemini attempt ${attempt} failed (model=${getModelName()}, status=${error.status ?? "none"}):`,
        error.message
      );
      if (attempt >= MAX_ATTEMPTS || !isRetryable(error)) throw toApiError(error);

      if (error instanceof InvalidAnswerError) {
        fullPrompt = `${prompt}\n\nYour previous answer was rejected: ${error.message}. Fix this.`;
      } else {
        await wait(RETRY_DELAY_MS);
      }
    }
  }
};

module.exports = { generateJson, getModelName, InvalidAnswerError };
