const express = require("express");
const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { aiLimiter } = require("../middleware/rateLimiters");
const {
  generateItinerarySchema,
  optimizeItinerarySchema,
} = require("../validation/schemas");

const {
  generateItinerary,
  optimizeItinerary,
} = require("../controllers/aiController");

const router = express.Router();

router.post(
  "/itinerary",
  protect,
  validate({ body: generateItinerarySchema }),
  aiLimiter,
  generateItinerary
);
router.post(
  "/optimize",
  protect,
  validate({ body: optimizeItinerarySchema }),
  aiLimiter,
  optimizeItinerary
);

module.exports = router;
