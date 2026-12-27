const mongoose = require("mongoose");
const { CATEGORIES, CURRENCIES } = require("../utils/constants");

// Photographer and licence, for photos chosen from Wikimedia Commons.
const creditSchema = new mongoose.Schema(
  { author: String, license: String, licenseUrl: String, pageUrl: String },
  { _id: false }
);

// Stops are stored in visiting order. The day number is the position in `days`.
const stopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: CATEGORIES, required: true },
    durationMinutes: { type: Number, required: true, min: 1 },
    estimatedCost: { type: Number, required: true, min: 0 },
    notes: { type: String, default: "", trim: true },
    visited: { type: Boolean, default: false },
    // null means the place could not be confirmed on the map.
    location: {
      type: new mongoose.Schema(
        { lat: { type: Number, required: true }, lon: { type: Number, required: true } },
        { _id: false }
      ),
      default: null,
    },
  },
  { _id: false }
);

const daySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    stops: { type: [stopSchema], default: [] },
  },
  { _id: false }
);

const itinerarySchema = new mongoose.Schema(
  {
    days: { type: [daySchema], required: true },
  },
  { _id: false }
);

const tripSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    destination: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    budget: {
      type: Number,
      required: true,
      min: 0,
    },

    currency: {
      type: String,
      enum: CURRENCIES,
      default: "INR",
    },

    // Not required here: trips created before this field existed don't have it.
    // New trips must include it (see createTripSchema).
    days: {
      type: Number,
      min: 1,
    },

    // Embedded, because a plan is always read and saved together with its trip.
    itinerary: {
      type: itinerarySchema,
      default: null,
    },

    image: {
      type: String,
      default: "",
    },

    imageCredit: { type: creditSchema, default: null },

    // The trip's scrapbook. Kept out of trip lists, see getMyTrips.
    photos: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true }, // needed to delete it from Cloudinary
        caption: { type: String, default: "", trim: true },
        place: { type: String, default: "", trim: true }, // the stop it shows, if any
        credit: { type: creditSchema, default: null },
        addedAt: { type: Date, default: Date.now },
      },
    ],

    // Who shares the costs. Only names: they don't need an account.
    members: [{ name: { type: String, required: true, trim: true } }],

    // Kept from the local guide.
    packing: [
      new mongoose.Schema(
        { text: { type: String, required: true }, packed: { type: Boolean, default: false } },
        { _id: false }
      ),
    ],
    savedDishes: [
      new mongoose.Schema(
        { name: { type: String, required: true }, price: { type: String, default: "" } },
        { _id: false }
      ),
    ],

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Trip", tripSchema);
