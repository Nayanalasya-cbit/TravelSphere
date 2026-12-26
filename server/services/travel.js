// Rough travel estimates from straight-line distance. No routing API is used, so
// treat results as "near" or "far", not as exact times.
// Keep in step with client/client/src/utils/itinerary.js
const EARTH_RADIUS_KM = 6371;
const ROAD_FACTOR = 1.4; // roads are longer than a straight line
const CITY_KMH = 25; // for the first 10 km
const OPEN_ROAD_KMH = 45; // for the rest
const FIXED_MINUTES = 10; // parking, waiting, walking in
const UNKNOWN_MINUTES = 30; // when either location is not known

const toRadians = (degrees) => (degrees * Math.PI) / 180;

const distanceKm = (a, b) => {
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
};

const travelMinutes = (from, to) => {
  if (!from || !to) return UNKNOWN_MINUTES;

  const roadKm = distanceKm(from, to) * ROAD_FACTOR;
  const cityKm = Math.min(roadKm, 10);
  const openRoadKm = roadKm - cityKm;

  return Math.round(
    FIXED_MINUTES + (cityKm / CITY_KMH) * 60 + (openRoadKm / OPEN_ROAD_KMH) * 60
  );
};

// Total travel between consecutive stops of one day.
const routeMinutes = (stops) =>
  stops
    .slice(1)
    .reduce((sum, stop, i) => sum + travelMinutes(stops[i].location, stop.location), 0);

module.exports = { travelMinutes, routeMinutes };
