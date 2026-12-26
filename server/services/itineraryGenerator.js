// AI suggests places -> the map confirms them -> the optimizer builds the days.
// Knows nothing about Express or MongoDB, so scripts and tests can call it directly.
const ApiError = require("../utils/ApiError");
const { optimize } = require("./optimizer");
const { routeMinutes } = require("./travel");

// The most a user waits for map lookups. Places are looked up in order of importance,
// so what is left unchecked is what matters least. The next plan finds more in the cache.
const LOOKUP_BUDGET_MS = 15_000;
const MIN_CONFIRMED_PER_DAY = 2;
const MAX_TITLE_LENGTH = 100;

const toStop = ({
  name,
  category,
  durationMinutes,
  estimatedCost,
  notes,
  location,
  visited = false,
}) => ({
  name,
  category,
  durationMinutes,
  estimatedCost,
  notes,
  location,
  visited,
});

// "Fort Aguada & Anjuna Beach": the two most important stops, in visiting order.
const makeTitle = (stops) => {
  if (stops.length === 0) return "Free day";

  const top = [...stops].sort((a, b) => (b.priority ?? 3) - (a.priority ?? 3)).slice(0, 2);
  return stops
    .filter((stop) => top.includes(stop))
    .map((stop) => stop.name)
    .join(" & ")
    .slice(0, MAX_TITLE_LENGTH)
    .trim();
};

const findDestination = async (geocoder, destination) => {
  const center = await geocoder.locateDestination(destination);
  if (center === null) {
    throw new ApiError(
      422,
      `We couldn't find "${destination}" on the map. Check the spelling, or try a nearby city.`
    );
  }
  return center; // undefined when the map service is down: carry on without it
};

const createItineraryGenerator = ({
  suggestPlaces,
  geocoder,
  lookupBudgetMs = LOOKUP_BUDGET_MS,
}) => {
  // -> { itinerary, skipped: [{ name, reason: "not_found" | "not_checked" | "no_room" }] }
  const generateItinerary = async (request) => {
    const start = Date.now();

    // Ask both at once. An unknown destination still fails right away.
    const suggesting = suggestPlaces(request);
    suggesting.catch(() => {}); // handled below, unless the destination fails first
    const center = await findDestination(geocoder, request.destination);
    const suggestions = (await suggesting).toSorted((a, b) => b.priority - a.priority);
    const suggestedAt = Date.now();

    const lookups = await geocoder.locatePlaces(
      request.destination,
      center,
      suggestions.map((place) => place.name),
      lookupBudgetMs
    );

    const seconds = (ms) => (ms / 1000).toFixed(1);
    console.log(
      `Planned ${request.days} day(s): AI ${seconds(suggestedAt - start)} s, ` +
        `map ${seconds(Date.now() - suggestedAt)} s for ${suggestions.length} places`
    );

    const confirmed = [];
    const unconfirmed = [];
    const seenOsmIds = new Set();

    for (const place of suggestions) {
      const { status, location = null, osmId } = lookups.get(place.name);

      if (status !== "found") unconfirmed.push({ ...place, location: null, status });
      else if (!seenOsmIds.has(osmId)) {
        // Two names for the same spot count once.
        seenOsmIds.add(osmId);
        confirmed.push({ ...place, location, status });
      }
    }

    // Prefer confirmed places. Use the others only when there are too few.
    const needsMore = confirmed.length < request.days * MIN_CONFIRMED_PER_DAY;
    const pool = needsMore ? [...confirmed, ...unconfirmed] : confirmed;

    const { days, unused } = optimize({
      places: pool,
      days: request.days,
      budget: request.budget,
    });

    if (days.every((stops) => stops.length === 0)) {
      throw new ApiError(422, "No plan fits this budget. Try a higher budget.");
    }

    const leftOut = needsMore ? unused : [...unused, ...unconfirmed];

    return {
      itinerary: {
        days: days.map((stops) => ({ title: makeTitle(stops), stops: stops.map(toStop) })),
      },
      skipped: leftOut.map(({ name, status }) => ({
        name,
        reason: status === "found" ? "no_room" : status,
      })),
    };
  };

  // Keeps every stop, finds missing locations, and moves stops to cut travel.
  // -> { itinerary, travelMinutes: { before, after } }
  const optimizeItinerary = async ({ destination, itinerary }) => {
    const stops = itinerary.days.flatMap((day) => day.stops);
    const missing = [...new Set(stops.filter((s) => !s.location).map((s) => s.name))];

    let lookups = new Map();
    if (missing.length > 0) {
      const center = await findDestination(geocoder, destination);
      lookups = await geocoder.locatePlaces(destination, center, missing, lookupBudgetMs);
    }

    const places = stops.map((stop) => ({
      ...stop,
      location: stop.location ?? lookups.get(stop.name)?.location ?? null,
    }));

    let next = 0;
    const initialDays = itinerary.days.map((day) => day.stops.map(() => next++));
    const { days } = optimize({ places, initialDays });

    const travel = (list) => list.reduce((sum, day) => sum + routeMinutes(day), 0);
    const daysBefore = initialDays.map((indexes) => indexes.map((i) => places[i]));

    return {
      itinerary: {
        days: days.map((dayStops, i) => {
          // Keep the user's title unless different stops moved in.
          const sameStops =
            dayStops.length === daysBefore[i].length &&
            dayStops.every((stop) => daysBefore[i].includes(stop));

          return {
            title: sameStops ? itinerary.days[i].title : makeTitle(dayStops),
            stops: dayStops.map(toStop),
          };
        }),
      },
      travelMinutes: { before: travel(daysBefore), after: travel(days) },
    };
  };

  return { generateItinerary, optimizeItinerary };
};

module.exports = { createItineraryGenerator };
