const mongoose = require("mongoose");

// Saved map lookups, so the same place is never requested twice.
const placeSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  result: { type: mongoose.Schema.Types.Mixed, default: null }, // null = not on the map
  expiresAt: { type: Date, required: true, expires: 0 }, // MongoDB deletes it at this time
});

module.exports = mongoose.model("Place", placeSchema);
