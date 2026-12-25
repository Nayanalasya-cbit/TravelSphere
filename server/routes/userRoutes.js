const express = require("express");
const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { updateProfileSchema } = require("../validation/schemas");
const {
  getProfile,
  updateProfile,
} = require("../controllers/userController");

const router = express.Router();

router.get("/profile", protect, getProfile);
router.put("/profile", protect, validate({ body: updateProfileSchema }), updateProfile);

module.exports = router;
