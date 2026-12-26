const express = require("express");
const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { plannerLimiter } = require("../middleware/rateLimiters");
const { guideRequestSchema } = require("../validation/schemas");
const { getGuide } = require("../controllers/guideController");

const router = express.Router();

router.post("/", protect, validate({ body: guideRequestSchema }), plannerLimiter, getGuide);

module.exports = router;
