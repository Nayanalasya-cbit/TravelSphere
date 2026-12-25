const jwt = require("jsonwebtoken");
const ApiError = require("../utils/ApiError");

const protect = (req, res, next) => {
  // "Bearer <token>" is the standard. A bare token is still accepted so the
  // old client keeps working while the new one is being deployed.
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();

  if (!token) throw new ApiError(401, "Please log in to continue");

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    req.user = { id: decoded.id };
  } catch {
    throw new ApiError(401, "Your session has expired. Please log in again.");
  }

  next();
};

module.exports = protect;
