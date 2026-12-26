// OpenStreetMap and Wikimedia both ask apps to identify themselves.
const userAgent = () =>
  `TravelSphere/1.0 (${process.env.GEOCODER_CONTACT || "student project"})`;

module.exports = userAgent;
