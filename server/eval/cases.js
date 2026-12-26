// Fixed trip requests, so results from different versions can be compared.
const trip = (id, destination, days, budget, currency = "INR") => ({
  id,
  request: { destination, days, budget, currency },
});

module.exports = [
  trip("goa-3", "Goa", 3, 15000),
  trip("hyderabad-2", "Hyderabad", 2, 5000),
  trip("jaipur-3", "Jaipur", 3, 12000),
  trip("kyoto-4", "Kyoto", 4, 60000, "JPY"),
  trip("paris-3", "Paris", 3, 400, "EUR"),
  trip("mysuru-2-low", "Mysuru", 2, 1500),
  trip("singapore-3", "Singapore", 3, 350, "SGD"),
  trip("udaipur-2", "Udaipur", 2, 6000),
  trip("bangkok-4", "Bangkok", 4, 9000, "THB"),
  trip("goa-7", "Goa", 7, 40000),
  trip("delhi-3-low", "Delhi", 3, 2500),
  trip("london-5", "London", 5, 500, "GBP"),
  trip("varanasi-2", "Varanasi", 2, 4000),
  trip("rome-3", "Rome", 3, 350, "EUR"),
  trip("munnar-3", "Munnar", 3, 9000),
  trip("mumbai-2", "Mumbai", 2, 5000),
  trip("dubai-4", "Dubai", 4, 1500, "AED"),
  trip("new-york-4", "New York City", 4, 500, "USD"),
  trip("hampi-2", "Hampi", 2, 3000),
  trip("darjeeling-3", "Darjeeling", 3, 8000),
];
