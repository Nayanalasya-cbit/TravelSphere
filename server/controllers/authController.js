const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const passwordReset = require("../services/passwordReset");
const toUserDto = require("../utils/userDto");

// New emails are stored in lowercase. Older accounts may contain capitals,
// so fall back to a case-insensitive match.
const findUserByEmail = async (email) => {
  const exactMatch = await User.findOne({ email }).select("+password");
  if (exactMatch) return exactMatch;

  return User.findOne({ email })
    .collation({ locale: "en", strength: 2 })
    .select("+password");
};

const registerUser = async (req, res) => {
  const { name, email, password } = req.body;

  if (await findUserByEmail(email)) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashedPassword });

  res.status(201).json({
    message: "User registered successfully",
    user: toUserDto(user),
  });
};

const loginUser = async (req, res) => {
  const { email, password } = req.body;

  const user = await findUserByEmail(email);
  const isMatch = user && (await bcrypt.compare(password, user.password));

  // One message for both cases, so login doesn't reveal which emails exist.
  if (!isMatch) throw new ApiError(401, "Invalid email or password");

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "1d",
  });

  res.status(200).json({ message: "Login successful", token });
};

const forgotPassword = async (req, res) => {
  passwordReset.assertEmailIsConfigured();

  // Answer first and do the work afterwards. The reply and its timing are then
  // the same for every address, so nobody can test which emails have accounts.
  res.status(200).json({
    message:
      "If an account exists with this email, a reset link has been sent. Please check your inbox and spam folder.",
    // Only on a laptop without email. Never tells whether the account exists.
    linkIsInTerminal: passwordReset.printsLinks(),
  });

  try {
    const user = await findUserByEmail(req.body.email);
    if (user) await passwordReset.sendResetLink(user);
    else console.log("Password reset requested, but no account uses that email.");
  } catch (error) {
    console.error("Password reset email FAILED:", error.message);
  }
};

const resetPassword = async (req, res) => {
  await passwordReset.resetPassword(req.body);

  res.status(200).json({ message: "Password changed. You can log in now." });
};

module.exports = { registerUser, loginUser, forgotPassword, resetPassword };
