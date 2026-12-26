// Keep in step with server/utils/constants.js
export const CATEGORIES = ["sight", "food", "activity", "shopping", "transport", "rest"];
export const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED", "SGD", "THB", "JPY"];
export const MAX_STOPS_PER_DAY = 10;
export const MAX_AI_DAYS = 14;

export const EMPTY_STOP = {
  name: "",
  category: "sight",
  durationMinutes: 60,
  estimatedCost: 0,
  notes: "",
  location: null,
};

const DAY_COLORS = ["#2563eb", "#dc2626", "#15803d", "#9333ea", "#c2410c", "#0e7490", "#be185d"];
export const dayColor = (dayIndex) => DAY_COLORS[dayIndex % DAY_COLORS.length];

const sum = (items, pick) => items.reduce((total, item) => total + (Number(pick(item)) || 0), 0);

// Rough travel estimate. Keep in step with server/services/travel.js
const toRadians = (degrees) => (degrees * Math.PI) / 180;

export function travelMinutes(from, to) {
  if (!from || !to) return 30;

  const h =
    Math.sin(toRadians(to.lat - from.lat) / 2) ** 2 +
    Math.cos(toRadians(from.lat)) *
      Math.cos(toRadians(to.lat)) *
      Math.sin(toRadians(to.lon - from.lon) / 2) ** 2;
  const roadKm = 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h))) * 1.4;
  const cityKm = Math.min(roadKm, 10);

  return Math.round(10 + (cityKm / 25) * 60 + ((roadKm - cityKm) / 45) * 60);
}

export const dayTravel = (day) =>
  day.stops
    .slice(1)
    .reduce((total, stop, i) => total + travelMinutes(day.stops[i].location, stop.location), 0);

export const hasLocations = (itinerary) =>
  itinerary.days.some((day) => day.stops.some((stop) => stop.location));

export const dayMinutes = (day) => sum(day.stops, (stop) => stop.durationMinutes);
export const dayCost = (day) => sum(day.stops, (stop) => stop.estimatedCost);
export const totalCost = (itinerary) => sum(itinerary.days, dayCost);

export function formatMoney(amount, currency = "INR") {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

// Number inputs hold text while the user types, so convert before sending.
// An empty box becomes null, which the server rejects instead of saving 0.
const toNumber = (value) => (value === "" ? null : Number(value));

export function toPayload(itinerary) {
  return {
    days: itinerary.days.map((day) => ({
      title: day.title,
      stops: day.stops.map((stop) => ({
        ...stop,
        durationMinutes: toNumber(stop.durationMinutes),
        estimatedCost: toNumber(stop.estimatedCost),
      })),
    })),
  };
}
