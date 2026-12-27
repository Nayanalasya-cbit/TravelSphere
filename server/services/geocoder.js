// Finds places on the map: first many at once through Wikipedia, then the rest one
// by one on OpenStreetMap through Nominatim.
// Usage policy: https://operations.osmfoundation.org/policies/nominatim/
//   - at most 1 request per second for the WHOLE app, not per user
//   - identify the app, cache results, and show OpenStreetMap attribution
const userAgent = require("../utils/userAgent");

const DEFAULT_URL = "https://nominatim.openstreetmap.org";
const MIN_INTERVAL_MS = 1_100;
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_FAILURES = 2; // then stop asking, the service is probably down
const MIN_RADIUS_DEGREES = 0.35; // search at least about 35 km around the destination

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// "Fort Aguada (North Goa)" -> "Fort Aguada"
const cleanName = (text) =>
  text
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const normalize = (text) => cleanName(text).toLowerCase();

// Every request waits its turn here, so parallel users share one queue.
let queue = Promise.resolve();
const takeTurn = (task, intervalMs) => {
  const turn = queue.then(task);
  queue = turn.catch(() => {}).then(() => wait(intervalMs));
  return turn;
};

const toResult = (item) => ({
  lat: Number(item.lat),
  lon: Number(item.lon),
  osmId: `${item.osm_type}/${item.osm_id}`,
  box: item.boundingbox?.map(Number), // [south, north, west, east]
  countryCode: item.address?.country_code?.toUpperCase() ?? null, // only for destinations
});

const searchArea = ({ lat, lon, box }) => {
  const [south, north, west, east] = box ?? [lat, lat, lon, lon];

  return {
    west: Math.min(west, lon - MIN_RADIUS_DEGREES),
    north: Math.max(north, lat + MIN_RADIUS_DEGREES),
    east: Math.max(east, lon + MIN_RADIUS_DEGREES),
    south: Math.min(south, lat - MIN_RADIUS_DEGREES),
  };
};

const isInside = ({ lat, lon }, { west, north, east, south }) =>
  lat >= south && lat <= north && lon >= west && lon <= east;

// cache: { getMany(keys) -> Map, set(key, result) }
// findCoordinates: optional fast lookup, see wikipedia.js
const createGeocoder = ({ cache, findCoordinates, intervalMs = MIN_INTERVAL_MS }) => {
  const request = async (params) => {
    const url = new URL("/search", process.env.GEOCODER_URL || DEFAULT_URL);
    url.search = new URLSearchParams({ format: "jsonv2", limit: "1", ...params });

    const res = await fetch(url, {
      headers: { "User-Agent": userAgent(), "Accept-Language": "en" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Nominatim answered ${res.status}`);

    const [first] = await res.json();
    return first ? toResult(first) : null;
  };

  // A cache problem should only make things slower, never break them.
  const readCache = async (keys) => {
    try {
      return await cache.getMany(keys);
    } catch (error) {
      console.error("Place cache read failed:", error.message);
      return new Map();
    }
  };

  const writeCache = (key, result) =>
    cache
      .set(key, result)
      .catch((error) => console.error("Place cache write failed:", error.message));

  const lookUp = async (key, params) => {
    const result = await takeTurn(() => request(params), intervalMs);
    await writeCache(key, result);
    return result;
  };

  // Adds every place the fast lookup knows to `known`. If it fails, the slow one takes over.
  const addFastResults = async (known, names, keyOf, area, destination) => {
    const missing = names.filter((name) => !known.has(keyOf(name)));
    if (!findCoordinates || missing.length === 0) return;

    let found;
    try {
      found = await findCoordinates([...new Set(missing.map(cleanName))]);
    } catch (error) {
      console.error("Fast place lookup failed:", error.message);
      return;
    }

    const ownNames = [normalize(destination), normalize(destination.split(",")[0])];

    await Promise.all(
      missing.map((name) => {
        const match = found.get(cleanName(name));

        // Skip places with the same name elsewhere, and names that only lead to the
        // article about the destination itself.
        if (!match || !isInside(match, area) || ownNames.includes(normalize(match.title))) {
          return undefined;
        }

        const result = { lat: match.lat, lon: match.lon, osmId: `wikipedia/${match.title}` };
        known.set(keyOf(name), result);
        return writeCache(keyOf(name), result);
      })
    );
  };

  // -> a location, null when it isn't on the map, or undefined when we couldn't check
  const locateDestination = async (destination) => {
    const name = normalize(destination);
    const key = `destination|${name}`;
    const cached = await readCache([key]);
    const saved = cached.get(key);
    // Places saved by an older version have no country yet, so look those up once more.
    if (saved === null || saved?.countryCode !== undefined) return saved;

    try {
      return await lookUp(key, { q: name, addressdetails: "1" });
    } catch (error) {
      console.error("Destination lookup failed:", error.message);
      return saved;
    }
  };

  // -> Map: name -> { status: "found" | "not_found" | "not_checked", location?, osmId? }
  const locatePlaces = async (destination, center, names, timeBudgetMs) => {
    const keyOf = (name) => `place|${normalize(destination)}|${normalize(name)}`;
    const deadline = Date.now() + timeBudgetMs;
    const area = center && searchArea(center);
    const known = await readCache(names.map(keyOf));
    if (area) await addFastResults(known, names, keyOf, area, destination);

    const results = new Map();
    let failures = 0;

    for (const name of names) {
      const key = keyOf(name);
      let result = known.get(key);

      const canAsk = area && failures < MAX_FAILURES && Date.now() < deadline;
      if (result === undefined && canAsk) {
        try {
          result = await lookUp(key, {
            q: normalize(name),
            viewbox: [area.west, area.north, area.east, area.south].join(","),
            bounded: "1",
          });
        } catch (error) {
          failures += 1;
          console.error(`Lookup failed for "${name}":`, error.message);
        }
      }

      if (result === undefined) results.set(name, { status: "not_checked" });
      else if (result === null) results.set(name, { status: "not_found" });
      else {
        results.set(name, {
          status: "found",
          location: { lat: result.lat, lon: result.lon },
          osmId: result.osmId,
        });
      }
    }

    return results;
  };

  return { locateDestination, locatePlaces };
};

module.exports = { createGeocoder, searchArea, isInside };
