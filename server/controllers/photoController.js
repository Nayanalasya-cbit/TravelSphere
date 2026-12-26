const ApiError = require("../utils/ApiError");
const placeCache = require("../services/placeCache");
const { storeImage } = require("../services/imageStore");
const { downloadPhoto, findPhotos } = require("../services/photoSearch");

const asUnavailable = (error) => {
  if (error instanceof ApiError) return error;

  console.error("Wikimedia Commons request failed:", error.message);
  return new ApiError(502, "Photos are not available right now. You can upload your own.");
};

const searchPhotos = async (req, res) => {
  const { destination } = req.body;
  const key = `photos|${destination.toLowerCase()}`;

  try {
    const cached = await placeCache.getMany([key]);
    if (cached.has(key)) return res.status(200).json({ photos: cached.get(key) ?? [] });

    const photos = await findPhotos(destination);
    await placeCache.set(key, photos.length > 0 ? photos : null);
    res.status(200).json({ photos });
  } catch (error) {
    throw asUnavailable(error);
  }
};

// Copies the chosen photo to our own storage. Called when the trip is saved.
const importPhoto = async (req, res) => {
  let photo;
  try {
    photo = await downloadPhoto(req.body.title);
  } catch (error) {
    throw asUnavailable(error);
  }

  const { imageUrl } = await storeImage(photo.buffer);
  res.status(200).json({ imageUrl, credit: photo.credit });
};

module.exports = { searchPhotos, importPhoto };
