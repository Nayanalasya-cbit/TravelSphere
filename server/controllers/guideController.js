const ApiError = require("../utils/ApiError");
const placeCache = require("../services/placeCache");
const { createGeocoder } = require("../services/geocoder");
const { createGuide } = require("../services/localGuide");
const { getClimate } = require("./weatherController");

const geocoder = createGeocoder({ cache: placeCache });

const getGuide = async (req, res) => {
  const { destination, month } = req.body;
  const key = `guide2|${destination}|${month ?? "any"}`.toLowerCase();

  const saved = (await placeCache.getMany([key])).get(key);
  if (saved) return res.status(200).json(saved);

  if ((await geocoder.locateDestination(destination)) === null) {
    throw new ApiError(422, `We couldn't find "${destination}" on the map. Check the spelling.`);
  }

  // Real weather makes the packing tips better, but the guide also works without it.
  const climate = month && (await getClimate(destination).catch(() => null));
  const guide = await createGuide({ destination, month, weather: climate?.months[month - 1] });
  await placeCache.set(key, guide);
  res.status(200).json(guide);
};

module.exports = { getGuide };
