const Trip = require("../models/Trip");
const ApiError = require("../utils/ApiError");

const UPDATABLE_FIELDS = [
  "title",
  "destination",
  "description",
  "budget",
  "days",
  "image",
];

const findOwnedTrip = async (tripId, userId) => {
  const trip = await Trip.findById(tripId);

  if (!trip) throw new ApiError(404, "Trip not found");
  if (String(trip.createdBy) !== userId) {
    throw new ApiError(403, "You can only change your own trips");
  }

  return trip;
};

const createTrip = async (req, res) => {
  const { title, destination, description, budget, days, image } = req.body;

  const trip = await Trip.create({
    title,
    destination,
    description,
    budget,
    days,
    image,
    createdBy: req.user.id,
  });

  res.status(201).json({ message: "Trip created successfully", trip });
};

const getMyTrips = async (req, res) => {
  const trips = await Trip.find({ createdBy: req.user.id });

  res.status(200).json(trips);
};

const updateTrip = async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user.id);

  // Copy only allowed fields. Anything left out, such as image, keeps its value.
  for (const field of UPDATABLE_FIELDS) {
    if (req.body[field] !== undefined) trip[field] = req.body[field];
  }
  await trip.save();

  res.status(200).json({ message: "Trip updated successfully", trip });
};

const deleteTrip = async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user.id);
  await trip.deleteOne();

  res.status(200).json({ message: "Trip deleted successfully" });
};

module.exports = {
  createTrip,
  getMyTrips,
  updateTrip,
  deleteTrip,
};
