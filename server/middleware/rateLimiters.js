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

// Planning uses the shared Gemini quota and map queue, so limit it per user.
// Must run after protect().
const aiLimiter = createLimiter({
  limit: 20,
  keyGenerator: (req) => req.user.id,
  handler: (req, res, next) =>
    next(new ApiError(429, "You've planned a lot of trips. Please wait a few minutes.")),
});

module.exports = { authLimiter, loginLimiter, aiLimiter };
