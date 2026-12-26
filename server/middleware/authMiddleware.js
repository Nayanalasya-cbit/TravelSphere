const jwt = require("jsonwebtoken");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");

const readToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return null;
  }
};

const protect = async (req, res, next) => {
  // "Bearer <token>" is the standard. A bare token is still accepted so the
  // old client keeps working while the new one is being deployed.
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) throw new ApiError(401, "Please log in to continue");

  const decoded = readToken(token);
  const user = decoded && (await User.findById(decoded.id).select("passwordChangedAt"));

  // A password reset logs out every older session. Token times are in whole seconds.
  const changedAt = Math.floor((user?.passwordChangedAt?.getTime() ?? 0) / 1000);
  if (!user || decoded.iat < changedAt) {
    throw new ApiError(401, "Your session has expired. Please log in again.");
  }

  req.user = { id: decoded.id };
  next();
};

module.exports = protect;
