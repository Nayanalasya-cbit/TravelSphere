const express = require("express");
const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { itinerarySchema } = require("../validation/schemas");

const {
  generateItinerary,
} = require("../controllers/aiController");

const router = express.Router();

router.post(
  "/itinerary",
  protect,
  validate({ body: itinerarySchema }),
  generateItinerary
);

module.exports = router;
