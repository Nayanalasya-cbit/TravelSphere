// Google Maps links that need no API key.
// Docs: https://developers.google.com/maps/documentation/urls/get-started
const BASE = "https://www.google.com/maps";

// Google allows 9 stops between start and end, but only 3 in phone browsers.
const MAX_POINTS = 10;
const MAX_POINTS_ON_PHONE = 5;

const maxPoints = () =>
  window.matchMedia("(pointer: coarse)").matches ? MAX_POINTS_ON_PHONE : MAX_POINTS;

const round = (degrees) => Number(degrees.toFixed(6)); // about 10 cm

// Coordinates are exact. Without them, Google searches for the name.
const toPoint = ({ name, location }, destination) =>
  location ? `${round(location.lat)},${round(location.lon)}` : `${name}, ${destination}`;

// One link: a pin for one stop, or a route through several in visiting order.
// Without stops it shows the destination.
export function buildGoogleMapsUrl(stops, destination) {
  if (stops.length < 2) {
    const query = stops.length === 1 ? toPoint(stops[0], destination) : destination;
    return `${BASE}/search/?${new URLSearchParams({ api: "1", query })}`;
  }

  const points = stops.map((stop) => toPoint(stop, destination));
  const params = { api: "1", origin: points[0], destination: points.at(-1) };
  if (points.length > 2) params.waypoints = points.slice(1, -1).join("|");
  return `${BASE}/dir/?${new URLSearchParams(params)}`;
}

// Cuts a long route into links Google accepts. Each part starts where the last one ended.
// -> [{ url, from, to }]
export function buildRouteParts(stops, destination, limit = maxPoints()) {
  // Several days at one place are one point on the route.
  const points = stops.filter(
    (stop, i) => i === 0 || toPoint(stop, destination) !== toPoint(stops[i - 1], destination)
  );

  const parts = [];
  let start = 0;
  do {
    const part = points.slice(start, start + limit);
    parts.push({
      url: buildGoogleMapsUrl(part, destination),
      from: part[0]?.name,
      to: part.at(-1)?.name,
    });
    start += limit - 1;
  } while (start < points.length - 1);

  return parts;
}
