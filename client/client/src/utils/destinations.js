import { cityOf } from "./places";

// Keep the keys in step with server/utils/constants.js
export const PLACE_CATEGORIES = [
  { key: "nature", label: "Hills and nature" },
  { key: "water", label: "Beaches and water" },
  { key: "culture", label: "Heritage, wildlife and culture" },
  { key: "city", label: "Cities and food" },
];

export const PLACE_TAGS = [
  { key: "family", label: "Family" },
  { key: "solo", label: "Solo" },
  { key: "couples", label: "Couples" },
  { key: "monsoon", label: "Good in monsoon" },
];

// These also have a curated list on the server, so they always open.
export const POPULAR = ["Kerala", "Goa", "Rajasthan", "Himachal Pradesh"];

// Keep in step with server/utils/slugify.js
export const slugify = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Suggestions say "Kerala, India", but the curated list on the server is called "kerala".
export const destinationSlug = (name) =>
  slugify(POPULAR.includes(cityOf(name)) ? cityOf(name) : name);

export const destinationPath = (name) => `/destinations/${destinationSlug(name)}`;

const MAX_STAY = 14; // days at one place

export const changeDays = (selected, id, change) => ({
  ...selected,
  [id]: Math.min(MAX_STAY, Math.max(1, selected[id] + change)),
});

// Adds the place with its recommended days, or takes it out again.
export function togglePlace(selected, place) {
  if (!(place.id in selected)) return { ...selected, [place.id]: place.recommendedDays };

  const rest = { ...selected };
  delete rest[place.id];
  return rest;
}

// selected: { [placeId]: days }. budget and days are what the user has, or null.
// Prices are per person, so everything is multiplied by the number of travellers.
export function summarizeSelection(places, selected, { budget, days, travellers }) {
  const chosen = places
    .filter(({ id }) => id in selected)
    .map((place) => ({ place, days: selected[place.id] }));
  const totalDays = chosen.reduce((sum, item) => sum + item.days, 0);
  const totalCost = chosen.reduce(
    (sum, item) => sum + item.place.avgDailyCost * item.days * travellers,
    0
  );

  return {
    chosen,
    totalDays,
    totalCost,
    budgetLeft: budget === null ? null : budget - totalCost,
    daysLeft: days === null ? null : days - totalDays,
  };
}

export function filterPlaces(places, filters, { selected, summary, travellers }) {
  const words = filters.search.trim().toLowerCase();

  return places.filter((place) => {
    const text = [place.name, place.vibe, ...place.highlights].join(" ").toLowerCase();
    if (words && !text.includes(words)) return false;
    if (filters.category && place.category !== filters.category) return false;
    if (!filters.tags.every((tag) => place.tags.includes(tag))) return false;

    // Places already added stay visible, so they can still be changed.
    if (filters.onlyFitting && !(place.id in selected)) {
      const cost = place.avgDailyCost * place.recommendedDays * travellers;
      if (summary.budgetLeft !== null && cost > summary.budgetLeft) return false;
      if (summary.daysLeft !== null && place.recommendedDays > summary.daysLeft) return false;
    }
    return true;
  });
}

export const costTier = (avgDailyCost) => {
  if (avgDailyCost <= 2500) return "Low cost";
  if (avgDailyCost <= 5000) return "Medium cost";
  return "High cost";
};

const MAX_TRIP_DAYS = 30;

const median = (values) => {
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

// Compares a budget with the usual daily cost of the places there, all in INR.
// The journey is not included. days may be null while the user is still typing.
// status: "comfortable" | "tight" | "too_low", or null without days
export function checkBudget(places, { budget, days, travellers }) {
  const costs = places.map(({ avgDailyCost }) => avgDailyCost * travellers);
  const typicalDay = median(costs);
  const cheapestDay = Math.min(...costs);
  const daysFor = (cost) => Math.min(MAX_TRIP_DAYS, Math.floor(budget / cost));

  let status = null;
  if (days) {
    status = "too_low";
    if (typicalDay * days <= budget) status = "comfortable";
    else if (cheapestDay * days <= budget) status = "tight";
  }

  return {
    typicalDay,
    status,
    maxDays: daysFor(typicalDay),
    maxCheapDays: daysFor(cheapestDay),
    missing: days ? Math.max(0, typicalDay * days - budget) : 0,
  };
}

const MAX_NOTE = 200; // same limit as the server

// Turns the chosen places into the start of a new trip, one itinerary day per day of stay.
export function toTripStart(name, { chosen, totalDays, totalCost }, { budget, travellers }) {
  return {
    title: `${name} trip`,
    destination: name,
    currency: "INR",
    days: totalDays,
    budget: budget ?? totalCost,
    travellers,
    description: chosen
      .map(({ place, days }) => `${place.name} (${days} ${days === 1 ? "day" : "days"})`)
      .join(", "),
    itinerary: {
      days: chosen.flatMap(({ place, days }) =>
        Array.from({ length: days }, (_, index) => ({
          title: days > 1 ? `${place.name}, day ${index + 1}` : place.name,
          stops: [
            {
              name: place.name,
              category: "sight",
              durationMinutes: 480,
              estimatedCost: place.avgDailyCost * travellers,
              notes: `Cost covers ${travellers === 1 ? "1 traveller" : `${travellers} travellers`} and a simple room. See ${place.highlights.join(", ")}.`.slice(
                0,
                MAX_NOTE
              ),
              location: place.location,
            },
          ],
        }))
      ),
    },
  };
}
