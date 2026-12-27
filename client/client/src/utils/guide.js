import { cityOf } from "./places";
import { slugify } from "./destinations";

// Keep the keys in step with server/utils/constants.js
export const DIETS = [
  { key: "veg", label: "Vegetarian" },
  { key: "vegan", label: "Vegan" },
  { key: "non-veg", label: "Non-veg" },
  { key: "halal", label: "Halal" },
];

export const WHERE = {
  street: "Street food",
  restaurant: "Restaurant",
  either: "Street or restaurant",
};

export const TABS = [
  { key: "overview", label: "Overview" },
  { key: "food", label: "Food" },
  { key: "phrases", label: "Phrases" },
  { key: "gallery", label: "Photos" },
  { key: "print", label: "Print or save" },
];

// options: { month, trip }
export function guidePath(place, tab = "overview", options = {}) {
  const search = new URLSearchParams(Object.entries(options).filter(([, value]) => value));
  return `/guide/${encodeURIComponent(place)}/${tab}${search.size > 0 ? `?${search}` : ""}`;
}

// The trip to save to when none was chosen: the newest one to the same city.
export const findTripFor = (trips, place) =>
  trips.findLast(
    ({ destination }) => slugify(cityOf(destination)) === slugify(cityOf(place))
  );

const roundRough = (amount) => Number(amount.toPrecision(2));

// "£12 – £18", or converted "₹1,400 – ₹2,100"
export function formatPrice({ priceMin, priceMax }, currency, rate) {
  const low = rate ? roundRough(priceMin * rate) : priceMin;
  const high = rate ? roundRough(priceMax * rate) : priceMax;
  const digits = Number.isInteger(low) && Number.isInteger(high) ? 0 : 2;

  const format = new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en", {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return low === high ? format.format(low) : `${format.format(low)} to ${format.format(high)}`;
}

const DISHES_PER_DAY = 3;

// Three dishes a day at the middle price of this guide, for one person.
export function estimateDailyFood(dishes) {
  const prices = dishes
    .map(({ priceMin, priceMax }) => (priceMin + priceMax) / 2)
    .toSorted((a, b) => a - b);
  return prices[Math.floor(prices.length / 2)] * DISHES_PER_DAY;
}
