const mongoose = require("mongoose");

// Saved map lookups, photo searches and price estimates, so the same thing is not requested twice.
const placeSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  result: { type: mongoose.Schema.Types.Mixed, default: null }, // null = nothing found
  expiresAt: { type: Date, required: true, expires: 0 }, // MongoDB deletes it at this time
});

module.exports = mongoose.model("Place", placeSchema);
