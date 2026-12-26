// Keep in step with client/client/src/utils/itinerary.js
const CATEGORIES = ["sight", "food", "activity", "shopping", "transport", "rest"];
const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED", "SGD", "THB", "JPY"];

// Kinds of places inside a destination, such as Munnar inside Kerala.
// Keep in step with client/client/src/utils/destinations.js
const PLACE_CATEGORIES = ["nature", "water", "culture", "city"];
const PLACE_TAGS = ["family", "solo", "couples", "monsoon"];
const DIETS = ["veg", "vegan", "non-veg", "halal"];
const EXPENSE_CATEGORIES = ["transport", "stay", "food", "activities", "shopping", "other"];

module.exports = {
  CATEGORIES,
  CURRENCIES,
  PLACE_CATEGORIES,
  PLACE_TAGS,
  DIETS,
  EXPENSE_CATEGORIES,
};
