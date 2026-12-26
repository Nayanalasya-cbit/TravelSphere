const { createItineraryGenerator } = require("../services/itineraryGenerator");
const { createGeocoder } = require("../services/geocoder");
const { suggestPlaces } = require("../services/placeSuggester");
const placeCache = require("../services/placeCache");
const { findPlaces } = require("../services/wikipedia");

const generator = createItineraryGenerator({
  suggestPlaces,
  geocoder: createGeocoder({ cache: placeCache, findCoordinates: findPlaces }),
});

// Both return a plan without saving it. It is stored when the user saves the trip.
const generateItinerary = async (req, res) => {
  res.status(200).json(await generator.generateItinerary(req.body));
};

const optimizeItinerary = async (req, res) => {
  res.status(200).json(await generator.optimizeItinerary(req.body));
};

module.exports = {
  generateItinerary,
  optimizeItinerary,
};
