// The only user fields that may ever leave the server.
const toUserDto = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
  createdAt: user.createdAt,
});

module.exports = toUserDto;
