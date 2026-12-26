const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
const ApiError = require("../utils/ApiError");

const FIFTEEN_MINUTES = 15 * 60 * 1000;

const createLimiter = (options) =>
  rateLimit({
    windowMs: FIFTEEN_MINUTES,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(new ApiError(429, "Too many attempts. Please try again in a few minutes.")),
    ...options,
  });

// All auth requests from one IP. Slows down guessing across many accounts.
const authLimiter = createLimiter({ limit: 100 });

// Failed logins for one IP + email pair. Must run after validate(),
// so the email is already a normalized string.
const loginLimiter = createLimiter({
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${req.body.email}`,
});

// Reset emails for one address, so nobody can flood an inbox or use up the
// daily email allowance. Must run after validate().
const resetEmailLimiter = createLimiter({
  limit: 3,
  keyGenerator: (req) => req.body.email,
});

// Planning uses the shared Gemini quota and map queue, so limit it per user.
// Must run after protect().
const aiLimiter = createLimiter({
  limit: 20,
  keyGenerator: (req) => req.user.id,
  handler: (req, res, next) =>
    next(new ApiError(429, "You've planned a lot of trips. Please wait a few minutes.")),
});

// Photo searches use Wikimedia's shared servers. Must run after protect().
const photoLimiter = createLimiter({
  limit: 60,
  keyGenerator: (req) => req.user.id,
  handler: (req, res, next) =>
    next(new ApiError(429, "Too many photo searches. Please wait a few minutes.")),
});

// Trying out budgets is mostly answered from saved prices, so allow more of it.
const plannerLimiter = createLimiter({
  limit: 40,
  keyGenerator: (req) => req.user.id,
  handler: (req, res, next) =>
    next(new ApiError(429, "You've checked a lot of trips. Please wait a few minutes.")),
});

const uploadLimiter = createLimiter({
  limit: 150,
  keyGenerator: (req) => req.user.id,
  handler: (req, res, next) =>
    next(new ApiError(429, "Too many uploads. Please wait a few minutes.")),
});

module.exports = {
  authLimiter,
  loginLimiter,
  resetEmailLimiter,
  aiLimiter,
  photoLimiter,
  plannerLimiter,
  uploadLimiter,
};
