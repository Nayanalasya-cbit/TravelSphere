const ApiError = require("../utils/ApiError");
const countries = require("../data/countries");
const placeCache = require("../services/placeCache");
const { createGeocoder } = require("../services/geocoder");
const { createGuide } = require("../services/localGuide");
const { findDishPhotos } = require("../services/dishPhotos");
const { getClimate } = require("./weatherController");

const DAYS_WITHOUT_PHOTOS = 1; // then try again

const geocoder = createGeocoder({ cache: placeCache });

// Added when answering, not saved, so a correction in the table reaches every guide.
const withCountry = ({ countryCode, ...guide }) => {
  const facts = countries[countryCode];
  return {
    ...guide,
    country: countryCode
      ? {
          name: new Intl.DisplayNames("en", { type: "region" }).of(countryCode),
          plugs: facts?.plugs ?? null,
          volts: facts?.volts ?? null,
          emergency: facts?.emergency ?? null,
        }
      : null,
  };
};

// Photos are an extra: without them the guide is still complete.
const addPhotos = async (dishes) => {
  try {
    const titles = dishes.map(({ wikiTitle }) => wikiTitle).filter(Boolean);
    const photos = await findDishPhotos(titles);
    return {
      dishes: dishes.map(({ wikiTitle, ...dish }) => ({
        ...dish,
        photo: photos.get(wikiTitle) ?? null,
      })),
      isComplete: true,
    };
  } catch (error) {
    console.error("Dish photos not available:", error.message);
    return {
      dishes: dishes.map(({ wikiTitle, ...dish }) => ({ ...dish, photo: null })),
      isComplete: false,
    };
  }
};

const buildGuide = async ({ destination, month }) => {
  const location = await geocoder.locateDestination(destination);
  if (location === null) {
    throw new ApiError(422, `We couldn't find "${destination}" on the map. Check the spelling.`);
  }

  // Real weather makes the packing list better, but the guide also works without it.
  const climate = month && (await getClimate(destination).catch(() => null));
  const countryCode = location?.countryCode ?? null;
  const guide = await createGuide({
    destination,
    month,
    weather: climate?.months[month - 1],
    currency: countries[countryCode]?.currency,
  });

  const { dishes, isComplete } = await addPhotos(guide.dishes);
  return { guide: { ...guide, dishes, countryCode }, isComplete };
};

const getGuide = async (req, res) => {
  const { destination, month } = req.body;
  const key = `guide3|${destination}|${month ?? "any"}`.toLowerCase();

  const saved = (await placeCache.getMany([key])).get(key);
  if (saved) return res.status(200).json(withCountry(saved));

  const { guide, isComplete } = await buildGuide(req.body);
  await placeCache.set(key, guide, isComplete ? undefined : DAYS_WITHOUT_PHOTOS);
  res.status(200).json(withCountry(guide));
};

module.exports = { getGuide };
