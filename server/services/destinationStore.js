const Destination = require("../models/Destination");

const KEEP_DAYS = 60;

const get = async (slug) => {
  const saved = await Destination.findOne({ slug }).lean();
  return saved && { slug: saved.slug, name: saved.name, subPlaces: saved.subPlaces };
};

const save = async ({ slug, name, subPlaces }) => {
  const expiresAt = new Date(Date.now() + KEEP_DAYS * 24 * 60 * 60 * 1000);
  await Destination.updateOne({ slug }, { $set: { name, subPlaces, expiresAt } }, { upsert: true });
};

module.exports = { get, save };
