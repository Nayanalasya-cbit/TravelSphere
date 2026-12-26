const curated = require("../data/curatedDestinations");
const placeCache = require("../services/placeCache");
const destinationStore = require("../services/destinationStore");
const { createDestinationExplorer } = require("../services/destinationExplorer");
const { createGeocoder } = require("../services/geocoder");
const { findPlaces } = require("../services/wikipedia");

const { explore } = createDestinationExplorer({
  store: destinationStore,
  locateDestination: createGeocoder({ cache: placeCache }).locateDestination,
  findPlaces,
  curated,
});

const getDestination = async (req, res) => {
  res.status(200).json(await explore(req.params.slug));
};

module.exports = { getDestination };
