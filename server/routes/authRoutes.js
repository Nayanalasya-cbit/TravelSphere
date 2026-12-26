const express = require("express");
const {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");
const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { authLimiter, loginLimiter, resetEmailLimiter } = require("../middleware/rateLimiters");
const {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require("../validation/schemas");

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

router.post(
  "/forgot-password",
  authLimiter,
  validate({ body: forgotPasswordSchema }),
  resetEmailLimiter,
  forgotPassword
);
router.post(
  "/reset-password",
  authLimiter,
  validate({ body: resetPasswordSchema }),
  resetPassword
);

router.get("/profile", protect, (req, res) => {
  res.json({
    message: "Profile access granted",
    user: req.user
  });
});

module.exports = router;
