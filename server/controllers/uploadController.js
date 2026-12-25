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

const uploadImage = async (req, res) => {
  let result;

  try {
    result = await uploadToCloudinary(req.file.buffer);
  } catch (error) {
    console.error("Cloudinary upload failed:", error.message);
    throw new ApiError(502, "The image could not be uploaded. Please try again.");
  }

  res.status(200).json({
    success: true,
    imageUrl: result.secure_url,
    publicId: result.public_id,
  });
};

module.exports = { uploadImage };
