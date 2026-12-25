const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const toUserDto = require("../utils/userDto");

const findCurrentUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(401, "This account no longer exists");
  return user;
};

const getProfile = async (req, res) => {
  const user = await findCurrentUser(req.user.id);

  res.status(200).json(toUserDto(user));
};

const updateProfile = async (req, res) => {
  const user = await findCurrentUser(req.user.id);
  const { name, avatar } = req.body;

  if (name !== undefined) user.name = name;
  if (avatar !== undefined) user.avatar = avatar;
  await user.save();

  res.status(200).json(toUserDto(user));
};

module.exports = {
  getProfile,
  updateProfile,
};
