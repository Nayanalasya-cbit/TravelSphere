const mongoose = require("mongoose");
const Place = require("../models/Place");

const DAY_MS = 24 * 60 * 60 * 1000;
const FOUND_DAYS = 90;
const NOT_FOUND_DAYS = 7; // someone may add the place to the map later

// The geocoder only needs these two functions, so the evaluation script
// can use a file instead of MongoDB.
const getMany = async (keys) => {
  // trusted() is needed because sanitizeFilter blocks $ operators everywhere else.
  const saved = await Place.find({ key: mongoose.trusted({ $in: keys }) }).lean();

  return new Map(saved.map(({ key, result }) => [key, result ?? null]));
};

const set = async (key, result) => {
  const days = result ? FOUND_DAYS : NOT_FOUND_DAYS;

  await Place.updateOne(
    { key },
    { $set: { result, expiresAt: new Date(Date.now() + days * DAY_MS) } },
    { upsert: true }
  );
};

module.exports = { getMany, set };
