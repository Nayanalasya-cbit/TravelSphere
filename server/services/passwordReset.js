const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const { isEmailConfigured, missingSettings, sendEmail } = require("./email");

const VALID_MINUTES = 30;

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

// Render sets RENDER on every service.
const isLive = () => process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);

// On a laptop without an email service, the link goes to the terminal instead.
const printsLinks = () => !isEmailConfigured() && !isLive();

// Called once when the server starts, so a missing setting is noticed right away.
const logEmailStatus = () => {
  if (isEmailConfigured()) {
    console.log(`Email: sending through Brevo as ${process.env.EMAIL_FROM}`);
  } else {
    const effect = isLive() ? "Password reset is OFF." : "Reset links are printed here instead.";
    console.warn(`Email: NOT set up (missing ${missingSettings().join(", ")}). ${effect}`);
  }
  if (isLive() && !process.env.CLIENT_URL) {
    console.warn("Email: CLIENT_URL is missing, so password reset is OFF.");
  }
};

const assertEmailIsConfigured = () => {
  if (isLive() && !(isEmailConfigured() && process.env.CLIENT_URL)) {
    console.error("Password reset needs BREVO_API_KEY, EMAIL_FROM and CLIENT_URL");
    throw new ApiError(503, "Password reset is not available right now.");
  }
};

const sendResetLink = async (user) => {
  const token = crypto.randomBytes(32).toString("hex");

  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        resetTokenHash: hashToken(token),
        resetTokenExpiresAt: new Date(Date.now() + VALID_MINUTES * 60 * 1000),
      },
    }
  );

  // The address comes from our settings, never from the request, which an attacker
  // controls. After "#", the token stays out of web server logs.
  const link = new URL("/reset-password", process.env.CLIENT_URL || "http://localhost:5173");
  link.hash = `token=${token}`;

  if (!isEmailConfigured()) {
    console.log(`\nPassword reset link (local testing only):\n${link}\n`);
    return;
  }

  const intro = "Someone asked to reset the password of your TravelSphere account.";
  const outro = `The link works once, for ${VALID_MINUTES} minutes. If this wasn't you, ignore this email and your password stays the same.`;

  const messageId = await sendEmail({
    to: user.email,
    subject: "Reset your TravelSphere password",
    text: `${intro}\n\nChoose a new password:\n${link}\n\n${outro}`,
    html: `<p>${intro}</p><p><a href="${link}">Choose a new password</a></p><p>${outro}</p>`,
  });
  console.log(`Password reset email accepted by Brevo (${messageId})`);
};

const resetPassword = async ({ token, password }) => {
  const findByToken = {
    resetTokenHash: hashToken(token),
    resetTokenExpiresAt: mongoose.trusted({ $gt: new Date() }),
  };
  const invalidLink = new ApiError(
    400,
    "This reset link has expired or was already used. Ask for a new one."
  );

  // Check first, so guesses don't cost a slow password hash.
  if (!(await User.exists(findByToken))) throw invalidLink;

  // One atomic step, so the same link can't be used twice at the same moment.
  const user = await User.findOneAndUpdate(findByToken, {
    $set: { password: await bcrypt.hash(password, 10), passwordChangedAt: new Date() },
    $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 },
  });
  if (!user) throw invalidLink;
};

module.exports = {
  assertEmailIsConfigured,
  logEmailStatus,
  printsLinks,
  sendResetLink,
  resetPassword,
};
