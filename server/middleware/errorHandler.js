const mongoose = require("mongoose");
const multer = require("multer");
const ApiError = require("../utils/ApiError");

const notFound = (req, res, next) => {
  next(new ApiError(404, "Route not found"));
};

// Turns known library errors into safe client errors.
const normalizeError = (err) => {
  if (err instanceof ApiError) return err;

  if (err instanceof multer.MulterError) {
    return err.code === "LIMIT_FILE_SIZE"
      ? new ApiError(413, "Image must be 5 MB or smaller")
      : new ApiError(400, "Send one image in the 'image' field");
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: `Invalid value for ${item.path}`,
    }));
    return new ApiError(400, "Validation failed", errors);
  }

  if (err instanceof mongoose.Error.CastError) {
    return new ApiError(400, `Invalid value for ${err.path}`);
  }

  if (err?.code === 11000) return new ApiError(409, "That record already exists");

  // Errors raised by express.json()
  if (err?.type === "entity.parse.failed") {
    return new ApiError(400, "Request body is not valid JSON");
  }
  if (err?.type === "entity.too.large") {
    return new ApiError(413, "Request body is too large");
  }

  return null;
};

// Express recognises error handlers by their four arguments, so keep `next`.
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const known = normalizeError(err);

  if (!known) {
    console.error(`${req.method} ${req.path} failed:`, err);
    return res.status(500).json({ message: "Something went wrong. Please try again." });
  }

  res.status(known.status).json({
    message: known.message,
    ...(known.errors && { errors: known.errors }),
  });
};

module.exports = { notFound, errorHandler };
