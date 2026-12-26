const { storeImage } = require("../services/imageStore");

const uploadImage = async (req, res) => {
  res.status(200).json({ success: true, ...(await storeImage(req.file.buffer)) });
};

module.exports = { uploadImage };
