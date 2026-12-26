const express = require("express");
const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { plannerLimiter } = require("../middleware/rateLimiters");
const { estimateSchema, discoverSchema } = require("../validation/schemas");
const { estimate, discover } = require("../controllers/plannerController");

const router = express.Router();

router.post("/estimate", protect, validate({ body: estimateSchema }), plannerLimiter, estimate);
router.post("/discover", protect, validate({ body: discoverSchema }), plannerLimiter, discover);

module.exports = router;
