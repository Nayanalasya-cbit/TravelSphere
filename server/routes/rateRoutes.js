const express = require("express");
const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { plannerLimiter } = require("../middleware/rateLimiters");
const { rateParamsSchema } = require("../validation/schemas");
const { getRate } = require("../controllers/rateController");

const router = express.Router();

router.get("/:base/:quote", protect, validate({ params: rateParamsSchema }), plannerLimiter, getRate);

module.exports = router;
