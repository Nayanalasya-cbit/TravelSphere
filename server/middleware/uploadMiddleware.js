const multer = require("multer");
const ApiError = require("../utils/ApiError");

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const TYPE_MESSAGE = "Only JPEG, PNG and WebP images are allowed";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 1, fieldSize: 1000 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) return cb(null, true);
    cb(new ApiError(415, TYPE_MESSAGE));
  },
});

// The MIME type is sent by the client and can be faked,
// so also check the first bytes of the file itself.
const looksLikeImage = (buffer) => {
  const isJpeg = buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  const isPng = buffer
    .subarray(0, 8)
    .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp =
    buffer.toString("latin1", 0, 4) === "RIFF" &&
    buffer.toString("latin1", 8, 12) === "WEBP";

  return isJpeg || isPng || isWebp;
};

const requireImage = (req, res, next) => {
  if (!req.file) throw new ApiError(400, "No image uploaded");
  if (!looksLikeImage(req.file.buffer)) throw new ApiError(415, TYPE_MESSAGE);
  next();
};

module.exports = { upload, requireImage, looksLikeImage, MAX_FILE_SIZE };
