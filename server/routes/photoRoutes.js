const express = require("express");
const protect = require("../middleware/authMiddleware");
const validate = require("../middleware/validate");
const { photoLimiter } = require("../middleware/rateLimiters");
const { searchPhotosSchema, importPhotoSchema } = require("../validation/schemas");
const { searchPhotos, importPhoto } = require("../controllers/photoController");

const router = express.Router();

router.post("/search", protect, validate({ body: searchPhotosSchema }), photoLimiter, searchPhotos);
router.post("/import", protect, validate({ body: importPhotoSchema }), photoLimiter, importPhoto);

module.exports = router;
