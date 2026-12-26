const mongoose = require("mongoose");
const { PLACE_CATEGORIES, PLACE_TAGS } = require("../utils/constants");

// One place to stay or visit inside a destination, such as Munnar inside Kerala.
const subPlaceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true }, // "munnar", unique inside the destination
    name: { type: String, required: true },
    category: { type: String, enum: PLACE_CATEGORIES, required: true },
    vibe: { type: String, default: "" }, // one line
    highlights: [String],
    avgDailyCost: { type: Number, required: true, min: 0 }, // INR, one person, room included
    recommendedDays: { type: Number, required: true, min: 1 },
    bestSeason: { type: String, default: "" },
    tags: [{ type: String, enum: PLACE_TAGS }],
    location: { type: new mongoose.Schema({ lat: Number, lon: Number }, { _id: false }), default: null },
    photo: {
      type: new mongoose.Schema({ url: String, creditUrl: String }, { _id: false }),
      default: null,
    },
  },
  { _id: false, id: false } // `id` is our own field, not Mongoose's shortcut
);

// Shared by all users, so each destination is asked from the AI only once.
// Embedded, because the places are always shown together and there are at most 16.
const destinationSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  subPlaces: [subPlaceSchema],
  expiresAt: { type: Date, required: true, expires: 0 }, // MongoDB deletes it at this time
});

module.exports = mongoose.model("Destination", destinationSchema);
