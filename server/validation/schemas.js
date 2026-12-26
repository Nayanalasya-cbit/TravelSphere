const { z } = require("zod");
const { CATEGORIES, CURRENCIES } = require("../utils/constants");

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

const currency = z.enum(CURRENCIES, { error: "Choose a supported currency" });

const location = z.strictObject({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});

const stopSchema = z.strictObject({
  name: text("Stop name", 120),
  category: z.enum(CATEGORIES, { error: "Choose a valid category" }),
  durationMinutes: z
    .number({ error: "Duration must be a number" })
    .int("Duration must be in whole minutes")
    .min(5, "Duration must be at least 5 minutes")
    .max(720, "Duration must be 12 hours or less"),
  estimatedCost: z
    .number({ error: "Cost must be a number" })
    .min(0, "Cost cannot be negative")
    .max(1_000_000_000, "Cost is too large"),
  notes: z.string().trim().max(200, "Notes must be 200 characters or fewer").default(""),
  location: location.nullable().default(null), // null = not confirmed on the map
});

// One suggestion from the AI. slice() because a long tip is no reason to reject a place.
const suggestedPlaceSchema = z.object({
  ...stopSchema.omit({ location: true }).shape,
  notes: z.string().default("").transform((value) => value.trim().slice(0, 200)),
  priority: z.number().int().min(1).max(5),
});

const itinerarySchema = z.strictObject({
  days: z
    .array(
      z.strictObject({
        title: text("Day title", 100),
        stops: z.array(stopSchema).max(10, "A day can have at most 10 stops"),
      })
    )
    .min(1, "An itinerary needs at least one day")
    .max(30, "An itinerary can have at most 30 days"),
});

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
  currency: currency.optional(),
  days,
  image: imageUrl.optional(),
  itinerary: itinerarySchema.nullable().optional(), // null removes the plan
});

const updateTripSchema = createTripSchema
  .partial()
  .refine(atLeastOneField, "Send at least one field to update");

const updateProfileSchema = z
  .strictObject({ name: text("Name", 80), avatar: imageUrl })
  .partial()
  .refine(atLeastOneField, "Send at least one field to update");

const generateItinerarySchema = z.strictObject({
  destination: text("Destination", 120),
  budget,
  currency: currency.default("INR"),
  days: days.max(14, "AI planning covers up to 14 days"),
});

const optimizeItinerarySchema = z.strictObject({
  destination: text("Destination", 120),
  itinerary: itinerarySchema,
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
  suggestedPlaceSchema,
  generateItinerarySchema,
  optimizeItinerarySchema,
  idParamSchema,
};
