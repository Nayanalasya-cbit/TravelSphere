const itineraryGenerator = require("../services/itineraryGenerator");

// Returns a plan without saving it. It is stored when the user saves the trip.
const generateItinerary = async (req, res) => {
  const itinerary = await itineraryGenerator.generateItinerary(req.body);

  res.status(200).json({ itinerary });
};

module.exports = {
  generateItinerary,
};
