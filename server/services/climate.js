// Usual weather for each month, from Open-Meteo's records of the last few years.
// Docs: https://open-meteo.com/en/docs/historical-weather-api
// Free for non-commercial use without a key. The page must credit Open-Meteo.
const ApiError = require("../utils/ApiError");

const DEFAULT_URL = "https://archive-api.open-meteo.com";
const YEARS = 5;
const REQUEST_TIMEOUT_MS = 15_000;
const RAINY_DAY_MM = 2.5; // the India Meteorological Department's limit for a rainy day

// What most travellers find pleasant. Every degree or rainy day outside it is one point.
const COMFORT = { minHigh: 18, maxHigh: 30, rainyDays: 5 };
const BEST_MARGIN = 3; // months this close to the best one are good too

const average = (values) => values.reduce((a, b) => a + b, 0) / values.length;

// daily: { time: ["2025-01-31"], temperature_2m_max, temperature_2m_min, precipitation_sum }
// -> 12 of { month, high, low, rainyDays }
const summarizeMonths = (daily) => {
  const months = Array.from({ length: 12 }, () => ({ highs: [], lows: [], rainy: 0 }));

  daily.time.forEach((date, i) => {
    const high = daily.temperature_2m_max[i];
    const low = daily.temperature_2m_min[i];
    const rain = daily.precipitation_sum[i];
    if (high === null || low === null || rain === null) return; // a gap in the records

    const month = months[Number(date.slice(5, 7)) - 1];
    month.highs.push(high);
    month.lows.push(low);
    if (rain >= RAINY_DAY_MM) month.rainy += 1;
  });

  if (months.some(({ highs }) => highs.length === 0)) throw new Error("Some months have no data");

  return months.map(({ highs, lows, rainy }, i) => ({
    month: i + 1,
    high: Math.round(average(highs)),
    low: Math.round(average(lows)),
    // Share of rainy days, scaled to a 30-day month, so gaps don't lower it.
    rainyDays: Math.round((rainy / highs.length) * 30),
  }));
};

const discomfort = ({ high, rainyDays }) =>
  Math.max(0, COMFORT.minHigh - high) +
  Math.max(0, high - COMFORT.maxHigh) +
  Math.max(0, rainyDays - COMFORT.rainyDays);

const findBestMonths = (months) => {
  const limit = Math.min(...months.map(discomfort)) + BEST_MARGIN;
  return months.filter((month) => discomfort(month) <= limit).map(({ month }) => month);
};

const fetchClimate = async ({ lat, lon }, year = new Date().getUTCFullYear()) => {
  const url = new URL("/v1/archive", process.env.WEATHER_URL || DEFAULT_URL);
  url.search = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    start_date: `${year - YEARS}-01-01`,
    end_date: `${year - 1}-12-31`,
    daily: "temperature_2m_max,temperature_2m_min,precipitation_sum",
    timezone: "auto",
  });

  const res = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Open-Meteo answered ${res.status}`);

  const months = summarizeMonths((await res.json()).daily);
  return { months, bestMonths: findBestMonths(months) };
};

const CACHE_DAYS = 180;

// deps: { cache: { getMany, set }, locateDestination, load }
const createClimate = ({ cache, locateDestination, load = fetchClimate }) => {
  // -> { months, bestMonths }
  const getClimate = async (destination) => {
    const key = `climate|${destination}`.toLowerCase();
    const saved = (await cache.getMany([key])).get(key);
    if (saved) return saved;

    const location = await locateDestination(destination);
    if (location === null) {
      throw new ApiError(422, `We couldn't find "${destination}" on the map. Check the spelling.`);
    }

    try {
      if (!location) throw new Error("the map service is not available");
      const climate = await load(location);
      await cache.set(key, climate, CACHE_DAYS);
      return climate;
    } catch (error) {
      console.error(`No weather for ${destination}:`, error.message);
      throw new ApiError(502, "Weather isn't available right now. Please try again later.");
    }
  };

  return { getClimate };
};

module.exports = { createClimate, fetchClimate, summarizeMonths, findBestMonths };
