const ApiError = require("../utils/ApiError");
const placeCache = require("../services/placeCache");
const { createGeocoder } = require("../services/geocoder");
const { estimateCosts, suggestDestinations } = require("../services/costEstimator");
const { estimateTrip, rankDestinations } = require("../services/tripCalculator");

const PRICE_CACHE_DAYS = 30;

const geocoder = createGeocoder({ cache: placeCache });

// The same prices are used while someone tries different budgets and days,
// so the answer is instant and does not jump around.
const getCostProfile = async (request) => {
  const { origin, destination, currency, month } = request;
  const key = `costs|${origin}|${destination}|${currency}|${month ?? "any"}`.toLowerCase();

  const cached = (await placeCache.getMany([key])).get(key);
  if (cached) return cached;

  const estimating = estimateCosts(request);
  estimating.catch(() => {}); // handled below, unless the destination fails first

  if ((await geocoder.locateDestination(destination)) === null) {
    throw new ApiError(
      422,
      `We couldn't find "${destination}" on the map. Check the spelling, or try a nearby city.`
    );
  }

  const profile = await estimating;
  await placeCache.set(key, profile, PRICE_CACHE_DAYS);
  return profile;
};

const estimate = async (req, res) => {
  const profile = await getCostProfile(req.body);

  res.status(200).json({
    ...estimateTrip(profile, req.body),
    transportMode: profile.transportMode,
    offSeasonMonths: profile.offSeason.months,
  });
};

const discover = async (req, res) => {
  const places = await suggestDestinations(req.body);

  res.status(200).json(rankDestinations(places, req.body));
};

module.exports = { estimate, discover };
