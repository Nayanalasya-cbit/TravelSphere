const Expense = require("../models/Expense");
const Trip = require("../models/Trip");
const ApiError = require("../utils/ApiError");
const { removeImages } = require("../services/imageStore");

const UPDATABLE_FIELDS = [
  "title",
  "destination",
  "description",
  "budget",
  "currency",
  "days",
  "image",
  "imageCredit",
  "itinerary",
];

const assertItineraryFits = ({ itinerary, days }) => {
  if (itinerary && itinerary.days.length !== days) {
    throw new ApiError(
      400,
      `The itinerary covers ${itinerary.days.length} day(s) but the trip has ${days ?? "no"} day(s). Regenerate or remove it.`
    );
  }
};

const findOwnedTrip = async (tripId, userId) => {
  const trip = await Trip.findById(tripId);

  if (!trip) throw new ApiError(404, "Trip not found");
  if (String(trip.createdBy) !== userId) {
    throw new ApiError(403, "You can only open your own trips");
  }

  return trip;
};

const createTrip = async (req, res) => {
  const {
    title,
    destination,
    description,
    budget,
    currency,
    days,
    image,
    imageCredit,
    itinerary,
  } = req.body;

  assertItineraryFits({ itinerary, days });

  const trip = await Trip.create({
    title,
    destination,
    description,
    budget,
    currency,
    days,
    image,
    imageCredit,
    itinerary,
    createdBy: req.user.id,
  });

  res.status(201).json({ message: "Trip created successfully", trip });
};

const getMyTrips = async (req, res) => {
  const trips = await Trip.find({ createdBy: req.user.id }).select("-photos");

  res.status(200).json(trips);
};

const getTrip = async (req, res) => {
  res.status(200).json(await findOwnedTrip(req.params.id, req.user.id));
};

const updateTrip = async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user.id);

  // A new photo never keeps the credit of the old one.
  if (req.body.image !== undefined) trip.imageCredit = null;

  // Copy only allowed fields. Anything left out, such as image, keeps its value.
  for (const field of UPDATABLE_FIELDS) {
    if (req.body[field] !== undefined) trip[field] = req.body[field];
  }
  assertItineraryFits(trip);
  await trip.save();

  res.status(200).json({ message: "Trip updated successfully", trip });
};

const setVisited = async (req, res) => {
  const { dayIndex, stopIndex, name, visited } = req.body;
  const trip = await findOwnedTrip(req.params.id, req.user.id);

  const stop = trip.itinerary?.days[dayIndex]?.stops[stopIndex];
  if (stop?.name !== name) {
    throw new ApiError(409, "This plan has changed. Reload the page and try again.");
  }

  stop.visited = visited;
  await trip.save();

  res.status(200).json({ visited });
};

const updateGuideNotes = async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user.id);
  const { packing, savedDishes } = req.body;

  if (packing) trip.packing = packing;
  if (savedDishes) trip.savedDishes = savedDishes;
  await trip.save();

  res.status(200).json({ packing: trip.packing, savedDishes: trip.savedDishes });
};

const deleteTrip = async (req, res) => {
  const trip = await findOwnedTrip(req.params.id, req.user.id);
  await trip.deleteOne();
  await Expense.deleteMany({ tripId: trip._id });
  await removeImages(trip.photos.map(({ publicId }) => publicId));

  res.status(200).json({ message: "Trip deleted successfully" });
};

module.exports = {
  createTrip,
  getMyTrips,
  getTrip,
  updateTrip,
  setVisited,
  updateGuideNotes,
  deleteTrip,
  findOwnedTrip,
};
