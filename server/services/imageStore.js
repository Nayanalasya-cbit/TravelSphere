const cloudinary = require("../config/cloudinary");
const ApiError = require("../utils/ApiError");

const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "travelsphere",
        resource_type: "image",
        allowed_formats: ["jpg", "png", "webp"],
      },
      (error, result) => (error ? reject(error) : resolve(result))
    );

    stream.end(buffer);
  });

// -> { imageUrl, publicId }
const storeImage = async (buffer) => {
  try {
    const result = await uploadToCloudinary(buffer);
    return { imageUrl: result.secure_url, publicId: result.public_id };
  } catch (error) {
    console.error("Cloudinary upload failed:", error.message);
    throw new ApiError(502, "The image could not be uploaded. Please try again.");
  }
};

// Best effort: a leftover file is harmless, so it never fails the request.
const removeImages = async (publicIds) => {
  const results = await Promise.allSettled(
    publicIds.map((publicId) => cloudinary.uploader.destroy(publicId))
  );
  const failed = results.filter(({ status }) => status === "rejected").length;
  if (failed > 0) console.error(`${failed} image(s) could not be deleted from Cloudinary`);
};

module.exports = { storeImage, removeImages };
