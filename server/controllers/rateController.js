const ApiError = require("../utils/ApiError");
const placeCache = require("../services/placeCache");
const { fetchRate } = require("../services/exchangeRates");

const CACHE_DAYS = 1;

const getRate = async (req, res) => {
  const { base, quote } = req.params;
  const key = `rate|${base}|${quote}`;

  const saved = (await placeCache.getMany([key])).get(key);
  if (saved) return res.status(200).json(saved);

  try {
    const result = { base, quote, rate: await fetchRate(base, quote) };
    await placeCache.set(key, result, CACHE_DAYS);
    res.status(200).json(result);
  } catch (error) {
    console.error(`No rate for ${base} to ${quote}:`, error.message);
    throw new ApiError(502, `Can't convert ${base} to ${quote} right now.`);
  }
};

module.exports = { getRate };
