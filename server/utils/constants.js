// Keep in step with client/client/src/utils/itinerary.js
const CATEGORIES = ["sight", "food", "activity", "shopping", "transport", "rest"];
const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED", "SGD", "THB", "JPY"];

// Kinds of places inside a destination, such as Munnar inside Kerala.
// Keep in step with client/client/src/utils/destinations.js
const PLACE_CATEGORIES = ["nature", "water", "culture", "city"];
const PLACE_TAGS = ["family", "solo", "couples", "monsoon"];
const DIETS = ["veg", "vegan", "non-veg", "halal"];
// Keep the next three in step with client/client/src/utils/guide.js
const PACKING_KINDS = ["rain", "layers", "sun", "shoes", "modest", "bag", "other"];
const CUSTOM_TOPICS = ["greeting", "tipping", "dress", "transport", "eating", "sacred", "other"];
const ALLERGENS = [
  "peanuts",
  "nuts",
  "dairy",
  "eggs",
  "gluten",
  "fish",
  "shellfish",
  "soy",
  "sesame",
];
const EXPENSE_CATEGORIES = ["transport", "stay", "food", "activities", "shopping", "other"];

module.exports = {
  CATEGORIES,
  CURRENCIES,
  PLACE_CATEGORIES,
  PLACE_TAGS,
  DIETS,
  PACKING_KINDS,
  CUSTOM_TOPICS,
  ALLERGENS,
  EXPENSE_CATEGORIES,
};
