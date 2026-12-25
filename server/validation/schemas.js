const { z } = require("zod");

const CLOUDINARY_PREFIX = "https://res.cloudinary.com/";

const text = (label, max) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`);

const email = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .max(254, "Email is too long")
  .pipe(z.email("Enter a valid email address"));

const budget = z
  .number({ error: "Budget must be a number" })
  .positive("Budget must be greater than 0")
  .max(1_000_000_000, "Budget is too large");

const days = z
  .number({ error: "Days must be a number" })
  .int("Days must be a whole number")
  .min(1, "Days must be at least 1")
  .max(30, "Days must be 30 or fewer");

const imageUrl = z
  .url({ error: "Image must be a valid URL" })
  .startsWith(CLOUDINARY_PREFIX, "Image must be uploaded through TravelSphere");

const atLeastOneField = (body) => Object.keys(body).length > 0;

// strictObject rejects unknown keys, so fields such as createdBy get a 400.
const registerSchema = z.strictObject({
  name: text("Name", 80),
  email,
  password: z
    .string({ error: "Password is required" })
    .min(8, "Password must be at least 8 characters")
    .refine(
      (value) => Buffer.byteLength(value, "utf8") <= 72,
      "Password is too long" // bcrypt ignores everything after 72 bytes
    ),
});

// No minimum length here: accounts made before the 8-character rule must still work.
const loginSchema = z.strictObject({
  email,
  password: z
    .string({ error: "Password is required" })
    .min(1, "Password is required")
    .max(1000, "Password is too long"),
});

const createTripSchema = z.strictObject({
  title: text("Title", 120),
  destination: text("Destination", 120),
  description: text("Description", 2000),
  budget,
  days,
  image: imageUrl.optional(),
});

const updateTripSchema = createTripSchema
  .partial()
  .refine(atLeastOneField, "Send at least one field to update");

const updateProfileSchema = z
  .strictObject({ name: text("Name", 80), avatar: imageUrl })
  .partial()
  .refine(atLeastOneField, "Send at least one field to update");

const itinerarySchema = z.strictObject({
  destination: text("Destination", 120),
  budget,
  days,
});

const idParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID"),
});

module.exports = {
  registerSchema,
  loginSchema,
  createTripSchema,
  updateTripSchema,
  updateProfileSchema,
  itinerarySchema,
  idParamSchema,
};
