const ApiError = require("../utils/ApiError");
const { findOwnedTrip } = require("./tripController");
const { copyPhoto } = require("./photoController");
const { storeImage, removeImages } = require("../services/imageStore");

const MAX_PHOTOS = 40; // keep in step with client/client/src/components/PhotoUploader.jsx

// Runs before the file is read, so nobody can upload to a trip that isn't theirs.
const loadTrip = async (req, res, next) => {
  req.trip = await findOwnedTrip(req.params.id, req.user.id);
  next();
};

const requireSpace = (req, res, next) => {
  if (req.trip.photos.length >= MAX_PHOTOS) {
    throw new ApiError(409, `A trip can have up to ${MAX_PHOTOS} photos. Delete one first.`);
  }
  next();
};

const findPhoto = (trip, photoId) => {
  const photo = trip.photos.id(photoId);
  if (!photo) throw new ApiError(404, "Photo not found");
  return photo;
};

// One photo per request. The client sends several at once, so one bad file
// or a lost connection never costs the others.
const addPhoto = async (req, res) => {
  const { trip } = req;
  const { imageUrl, publicId } = await storeImage(req.file.buffer);

  // Mongoose saves this as $push, so uploads running side by side don't overwrite each other.
  trip.photos.push({ url: imageUrl, publicId, place: req.body.place });
  await trip.save();

  res.status(201).json({ photo: trip.photos.at(-1) });
};

// Copies a free photo into the scrapbook, together with its credit.
const importTripPhoto = async (req, res) => {
  const { trip } = req;
  const { title, place } = req.body;
  const { imageUrl, publicId, credit } = await copyPhoto(title);

  trip.photos.push({ url: imageUrl, publicId, place, credit });
  await trip.save();

  res.status(201).json({ photo: trip.photos.at(-1) });
};

const updateCaption = async (req, res) => {
  const photo = findPhoto(req.trip, req.params.photoId);
  photo.caption = req.body.caption;
  await req.trip.save();

  res.status(200).json({ photo });
};

const deletePhoto = async (req, res) => {
  const photo = findPhoto(req.trip, req.params.photoId);
  const { publicId } = photo;

  photo.deleteOne();
  await req.trip.save();
  await removeImages([publicId]);

  res.status(200).json({ message: "Photo deleted" });
};

module.exports = { loadTrip, requireSpace, addPhoto, importTripPhoto, updateCaption, deletePhoto };
