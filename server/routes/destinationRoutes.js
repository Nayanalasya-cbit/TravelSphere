const express = require("express");
const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { plannerLimiter } = require("../middleware/rateLimiters");
const { slugParamsSchema } = require("../validation/schemas");
const { getDestination } = require("../controllers/destinationController");

const router = express.Router();

router.get("/:slug", protect, validate({ params: slugParamsSchema }), plannerLimiter, getDestination);

module.exports = router;
