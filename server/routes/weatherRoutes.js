const express = require("express");
const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { plannerLimiter } = require("../middleware/rateLimiters");
const { weatherParamsSchema } = require("../validation/schemas");
const { getWeather } = require("../controllers/weatherController");

const router = express.Router();

router.get(
  "/:destination",
  protect,
  validate({ params: weatherParamsSchema }),
  plannerLimiter,
  getWeather
);

module.exports = router;
