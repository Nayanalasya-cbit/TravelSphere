const { z } = require("zod");
const {
  CATEGORIES,
  CURRENCIES,
  PLACE_CATEGORIES,
  PLACE_TAGS,
  DIETS,
  PACKING_KINDS,
  CUSTOM_TOPICS,
  ALLERGENS,
  EXPENSE_CATEGORIES,
} = require("../utils/constants");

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
  visited: z.boolean().default(false),
});

// One suggestion from the AI. slice() because a long tip is no reason to reject a place.
const suggestedPlaceSchema = z.object({
  ...stopSchema.omit({ location: true, visited: true }).shape,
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

const httpsUrl = (prefix) => z.url().startsWith(prefix).max(1000);

const imageCredit = z.strictObject({
  author: z.string().max(120),
  license: z.string().max(60),
  licenseUrl: z.union([z.literal(""), httpsUrl("https://")]),
  pageUrl: httpsUrl("https://commons.wikimedia.org/"),
});

const searchPhotosSchema = z.strictObject({ destination: text("Destination", 120) });

const importPhotoSchema = z.strictObject({
  title: z
    .string({ error: "Choose a photo" })
    .max(300, "Choose a photo")
    .regex(/^File:[^|]+$/, "Choose a photo"),
});

const photoPlace = z.string().trim().max(120, "Place name is too long").default("");

const importTripPhotoSchema = importPhotoSchema.extend({ place: photoPlace });

const photoFieldsSchema = z.strictObject({ place: photoPlace });

// The name guards against marking the wrong stop when the plan changed in another tab.
const visitedSchema = z.strictObject({
  dayIndex: z.number().int().min(0).max(29),
  stopIndex: z.number().int().min(0).max(9),
  name: text("Stop name", 120),
  visited: z.boolean({ error: "Choose visited or not visited" }),
});

// Prices for one thing at three levels, cheapest first.
const costLevels = z
  .object({
    budget: z.number().min(0),
    standard: z.number().min(0),
    luxury: z.number().min(0).max(1_000_000_000),
  })
  .refine(
    ({ budget: low, standard, luxury }) => low <= standard && standard <= luxury,
    "budget must be the lowest amount and luxury the highest"
  );

const costs = {
  transport: costLevels,
  stay: costLevels,
  food: costLevels,
  localTransport: costLevels,
  activities: costLevels,
};

const month = z
  .number({ error: "Choose a month" })
  .int("Choose a month")
  .min(1, "Choose a month")
  .max(12, "Choose a month");

// AI answers: what the model returned, checked before any maths.
const costProfileSchema = z.object({
  ...costs,
  transportMode: z.string().trim().min(1).max(60),
  offSeason: z.object({
    months: z.array(month).max(12),
    savingPercent: z.number().min(0).max(60),
  }),
  nearby: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        dailyCostPercent: z.number().min(10).max(100),
        reason: z.string().trim().max(200),
      })
    )
    .transform((places) => places.slice(0, 3)),
});

const suggestedDestinationSchema = z.object({
  name: z.string().trim().min(1).max(120),
  reason: z.string().trim().max(200),
  ...costs,
});

const travellers = z
  .number({ error: "Enter the number of travellers" })
  .int("Travellers must be a whole number")
  .min(1, "At least 1 traveller")
  .max(20, "At most 20 travellers");

const estimateSchema = z
  .strictObject({
    origin: text("Starting place", 120),
    destination: text("Destination", 120),
    currency,
    travellers,
    month: month.optional(),
    budget: budget.optional(),
    days: days.optional(),
  })
  .refine(
    (request) => request.budget !== undefined || request.days !== undefined,
    "Enter a budget, a number of days, or both"
  );

const discoverSchema = z.strictObject({
  origin: text("Starting place", 120),
  currency,
  travellers,
  month: month.optional(),
  budget,
  days,
});

const shortText = (max) => z.string().trim().transform((value) => value.slice(0, max));

// AI answer: one place inside a destination.
const subPlaceSchema = z.object({
  name: z.string().trim().min(1).max(80),
  category: z.enum(PLACE_CATEGORIES),
  vibe: shortText(120),
  highlights: z.array(shortText(60)).transform((items) => items.slice(0, 4)),
  avgDailyCost: z.number().min(100).max(200_000),
  recommendedDays: z.number().int().min(1).max(7),
  bestSeason: shortText(40),
  tags: z.array(z.enum(PLACE_TAGS)).max(PLACE_TAGS.length),
});

const isoCurrency = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code");

// AI answer: the local guide.
const guideContentSchema = z.object({
  packing: z
    .array(z.object({ kind: z.enum(PACKING_KINDS), text: shortText(120).pipe(z.string().min(1)) }))
    .min(4)
    .transform((items) => items.slice(0, 10)),
  customs: z
    .array(z.object({ topic: z.enum(CUSTOM_TOPICS), text: shortText(200) }))
    .min(3)
    .transform((items) => items.slice(0, 7)),
  transport: z.array(shortText(200)).min(2).max(6),
  airport: z.array(shortText(200)).max(5),
  sim: shortText(300),
  currency: isoCurrency,
  dishes: z
    .array(
      z
        .object({
          name: z.string().trim().min(1).max(80),
          wikiTitle: z.string().trim().max(120).default(""),
          description: shortText(140),
          diets: z.array(z.enum(DIETS)),
          allergens: z.array(
            z.object({ name: z.enum(ALLERGENS), likelihood: z.enum(["usually", "sometimes"]) })
          ),
          where: z.enum(["street", "restaurant", "either"]),
          priceMin: z.number().min(0),
          priceMax: z.number().min(0).max(100_000_000),
        })
        .refine(({ priceMin, priceMax }) => priceMin <= priceMax, "priceMin must be the lowest")
    )
    .min(4)
    .max(12),
  language: z.string().trim().min(1).max(80),
  languageCode: z
    .string()
    .trim()
    .regex(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/, "Use a language code such as ml-IN"),
  phrases: z
    .array(
      z.object({
        meaning: z.string().trim().min(1).max(120),
        local: z.string().trim().min(1).max(120),
        pronunciation: z.string().trim().max(120).default(""),
      })
    )
    .min(5)
    .max(14),
});

const rateParamsSchema = z.object({ base: isoCurrency, quote: isoCurrency });

// What the user keeps from a guide. Each list replaces the saved one.
const guideNotesSchema = z
  .strictObject({
    packing: z
      .array(z.strictObject({ text: text("Item", 120), packed: z.boolean() }))
      .max(40, "A packing list can have up to 40 items"),
    savedDishes: z
      .array(z.strictObject({ name: text("Dish", 80), price: z.string().max(40).default("") }))
      .max(40, "You can save up to 40 dishes"),
  })
  .partial()
  .refine((body) => Object.keys(body).length > 0, "Send at least one list");

const guideRequestSchema = z.strictObject({
  destination: text("Destination", 120),
  month: month.optional(),
});

const slugParamsSchema = z.object({
  slug: z
    .string()
    .max(80, "Unknown destination")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Unknown destination"),
});

const weatherParamsSchema = z.object({ destination: text("Destination", 120) });

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID");

const memberSchema = z.strictObject({ name: text("Name", 40) });

const expenseSchema = z
  .strictObject({
    title: text("Description", 80),
    amount: z
      .number({ error: "Amount must be a number" })
      .positive("Amount must be greater than 0")
      .max(1_000_000_000, "Amount is too large"),
    category: z.enum(EXPENSE_CATEGORIES, { error: "Choose a category" }),
    paidBy: objectId.optional(),
    splitBetween: z
      .array(objectId)
      .min(1, "Choose who shares this")
      .refine((ids) => new Set(ids).size === ids.length, "Each person counts once")
      .optional(),
  })
  .refine(
    ({ paidBy, splitBetween }) => Boolean(paidBy) === Boolean(splitBetween),
    "Choose both who paid and who shares this"
  );

const captionSchema = z.strictObject({
  caption: z.string({ error: "Enter a caption" }).trim().max(200, "Caption is too long"),
});

const atLeastOneField = (body) => Object.keys(body).length > 0;

const newPassword = z
  .string({ error: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Password is too long" // bcrypt ignores everything after 72 bytes
  );

// strictObject rejects unknown keys, so fields such as createdBy get a 400.
const registerSchema = z.strictObject({
  name: text("Name", 80),
  email,
  password: newPassword,
});

const forgotPasswordSchema = z.strictObject({ email });

const resetPasswordSchema = z.strictObject({
  token: z
    .string({ error: "This reset link is not valid" })
    .regex(/^[0-9a-f]{64}$/, "This reset link is not valid"),
  password: newPassword,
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
  imageCredit: imageCredit.nullable().optional(),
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

const idParamSchema = z.object({ id: objectId });
const photoParamsSchema = z.object({ id: objectId, photoId: objectId });
const expenseParamsSchema = z.object({ id: objectId, expenseId: objectId });
const memberParamsSchema = z.object({ id: objectId, memberId: objectId });

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  createTripSchema,
  updateTripSchema,
  updateProfileSchema,
  itinerarySchema,
  suggestedPlaceSchema,
  generateItinerarySchema,
  searchPhotosSchema,
  importPhotoSchema,
  importTripPhotoSchema,
  photoFieldsSchema,
  visitedSchema,
  optimizeItinerarySchema,
  idParamSchema,
  photoParamsSchema,
  captionSchema,
  subPlaceSchema,
  guideContentSchema,
  guideRequestSchema,
  guideNotesSchema,
  rateParamsSchema,
  slugParamsSchema,
  expenseSchema,
  expenseParamsSchema,
  memberSchema,
  memberParamsSchema,
  weatherParamsSchema,
  costProfileSchema,
  suggestedDestinationSchema,
  estimateSchema,
  discoverSchema,
};
