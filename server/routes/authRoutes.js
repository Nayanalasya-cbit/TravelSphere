const express = require("express");
const { registerUser, loginUser } = require("../controllers/authController");
const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { authLimiter, loginLimiter } = require("../middleware/rateLimiters");
const { registerSchema, loginSchema } = require("../validation/schemas");

const router = express.Router();

router.get("/test", (req, res) => {
  res.send("Auth Route Working");
});

router.post("/register", authLimiter, validate({ body: registerSchema }), registerUser);
router.post(
  "/login",
  authLimiter,
  validate({ body: loginSchema }),
  loginLimiter,
  loginUser
);

router.get("/profile", protect, (req, res) => {
  res.json({
    message: "Profile access granted",
    user: req.user
  });
});

module.exports = router;
