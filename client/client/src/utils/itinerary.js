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

// Every colour is dark enough for white text on top.
const DAY_COLORS = ["#0b5d3b", "#1f5fbf", "#a3264b", "#8a5200", "#6b3fa0", "#00707a", "#4a5568"];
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

const DAY_START = 9 * 60; // minutes after midnight
const LATE = 22 * 60;

const partOfDay = (minutes) => {
  if (minutes < 12 * 60) return "Morning";
  return minutes < 17 * 60 ? "Afternoon" : "Evening";
};

// When each stop starts, if the day begins at 9 AM and follows the visiting order.
// Worked out instead of saved, so it is always right after moving or editing a stop.
export function daySchedule(day) {
  let clock = DAY_START;

  const stops = day.stops.map((stop, i) => {
    if (i > 0) clock += travelMinutes(day.stops[i - 1].location, stop.location);
    const start = Math.round(clock / 5) * 5; // travel times are too rough for exact minutes
    clock += Number(stop.durationMinutes) || 0;
    return { start, part: partOfDay(start) };
  });

  return {
    stops: stops.map((stop, i) => ({ ...stop, isNewPart: stop.part !== stops[i - 1]?.part })),
    isTooLong: clock > LATE,
  };
}

// 545 -> "9:05 AM"
export function formatTime(minutes) {
  const hours = Math.floor(minutes / 60) % 24;
  return `${hours % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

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

// Keeps paise and cents, for amounts that people really pay each other.
export const formatExact = (amount, currency = "INR") =>
  new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en", {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);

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

// Finds the first mistake in a plan, so the editor can open that stop.
// Returns { dayIndex, stopIndex, message } or null.
export function findPlanProblem(itinerary) {
  for (const [dayIndex, day] of itinerary.days.entries()) {
    if (!day.title.trim()) {
      return { dayIndex, stopIndex: null, message: `Day ${dayIndex + 1} needs a title.` };
    }

    for (const [stopIndex, stop] of day.stops.entries()) {
      const minutes = toNumber(stop.durationMinutes);
      const cost = toNumber(stop.estimatedCost);
      let problem = "";

      if (!stop.name.trim()) problem = "add a place name";
      else if (!Number.isInteger(minutes) || minutes < 5 || minutes > 720) {
        problem = "minutes must be a whole number from 5 to 720";
      } else if (cost === null || !(cost >= 0)) problem = "add a cost, or 0 if it is free";

      if (problem) {
        return {
          dayIndex,
          stopIndex,
          message: `Day ${dayIndex + 1}, stop ${stopIndex + 1}: ${problem}.`,
        };
      }
    }
  }

  return null;
}
