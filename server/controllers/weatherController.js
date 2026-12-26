const placeCache = require("../services/placeCache");
const { createClimate } = require("../services/climate");
const { createGeocoder } = require("../services/geocoder");

const climate = createClimate({
  cache: placeCache,
  locateDestination: createGeocoder({ cache: placeCache }).locateDestination,
});

const getWeather = async (req, res) => {
  res.status(200).json(await climate.getClimate(req.params.destination));
};

module.exports = { getWeather, getClimate: climate.getClimate };
