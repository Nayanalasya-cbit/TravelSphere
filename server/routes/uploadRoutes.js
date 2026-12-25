const express = require("express");
const protect = require("../middleware/authMiddleware");
const { upload, requireImage } = require("../middleware/uploadMiddleware");
const { uploadImage } = require("../controllers/uploadController");

const router = express.Router();

// protect runs first, so anonymous uploads are rejected before the file is read.
router.post("/", protect, upload.single("image"), requireImage, uploadImage);

module.exports = router;
