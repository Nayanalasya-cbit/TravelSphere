// Lists the places inside a destination, such as Munnar and Varkala inside Kerala.
// Order: saved list -> AI list -> curated list, so a known region is never a blank page.
const ApiError = require("../utils/ApiError");
const slugify = require("../utils/slugify");
const { generateJson, InvalidAnswerError } = require("./geminiClient");
const { isInside, searchArea } = require("./geocoder");
const { PLACE_CATEGORIES, PLACE_TAGS } = require("../utils/constants");
const { subPlaceSchema } = require("../validation/schemas");

const MIN_PLACES = 5;
const MAX_PLACES = 16;

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    places: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string", description: "Name as in its Wikipedia article" },
          category: { type: "string", format: "enum", enum: PLACE_CATEGORIES },
          vibe: { type: "string", description: "What it feels like, one line, under 90 characters" },
          highlights: { type: "array", items: { type: "string" }, description: "3 sights there" },
          avgDailyCost: { type: "number" },
          recommendedDays: { type: "integer" },
          bestSeason: { type: "string", description: "Such as: Oct to Mar" },
          tags: { type: "array", items: { type: "string", format: "enum", enum: PLACE_TAGS } },
        },
        required: [
          "name",
          "category",
          "vibe",
          "highlights",
          "avgDailyCost",
          "recommendedDays",
          "bestSeason",
          "tags",
        ],
      },
    },
  },
  required: ["places"],
};

const buildPrompt = (name) =>
  `List 10 to 14 places to visit in ${name}, for someone planning a trip there.

Rules:
- If ${name} is a state, region or country, list its towns and areas. If it is a city, list its districts and sights.
- Only real places inside ${name} or a short trip away. Do not repeat a place.
- category: "nature" = hills, forests, waterfalls; "water" = beaches, lakes, rivers, backwaters; "culture" = heritage, temples, museums, wildlife parks; "city" = neighbourhoods, markets, food, nightlife. Use at least three of them.
- avgDailyCost is in INR for one person for one day: a simple room, food, local transport and tickets.
- recommendedDays is a whole number from 1 to 5.
- tags: "family", "solo", "couples", and "monsoon" only if it is good and safe to visit in the rainy season.`;

const askForPlaces = (name) =>
  generateJson({
    prompt: buildPrompt(name),
    schema: RESPONSE_SCHEMA,
    parse: (json) => {
      const unique = new Map();
      for (const item of Array.isArray(json?.places) ? json.places : []) {
        const { success, data } = subPlaceSchema.safeParse(item);
        const id = success && slugify(data.name);
        if (id && !unique.has(id)) unique.set(id, { id, ...data });
      }
      if (unique.size < MIN_PLACES) {
        throw new InvalidAnswerError(`only ${unique.size} valid places`);
      }
      return [...unique.values()].slice(0, MAX_PLACES);
    },
  });

// deps: { store: { get(slug), save(destination) }, locateDestination, findPlaces, curated }
const createDestinationExplorer = ({ store, locateDestination, findPlaces, curated }) => {
  // Adds photos and locations. accepts() decides whether a match is the right place.
  const addDetails = async (places, accepts) => {
    let found = new Map();
    try {
      found = await findPlaces(places.map((place) => place.name));
    } catch (error) {
      console.error("Place photos not available:", error.message);
    }

    return places.map((place) => {
      const match = found.get(place.name);
      if (!match || !accepts(match)) return { ...place, location: null, photo: null };
      return { ...place, location: { lat: match.lat, lon: match.lon }, photo: match.photo };
    });
  };

  const buildFromAi = async (slug, name) => {
    const asking = askForPlaces(name);
    asking.catch(() => {}); // handled below, unless the destination fails first

    const center = await locateDestination(name);
    if (center === null) throw new ApiError(404, `We couldn't find "${name}" on the map.`);

    // Without the map we can't tell places with the same name apart, so add no photos.
    const area = center && searchArea(center);
    const places = await addDetails(await asking, (match) => Boolean(area) && isInside(match, area));

    return { slug, name, subPlaces: places };
  };

  const find = async (slug) => {
    const saved = await store.get(slug);
    if (saved) return { ...saved, isCurated: false };

    const fallback = curated[slug];
    const name =
      fallback?.name ?? slug.replace(/(^|-)(.)/g, (_, dash, letter) => `${dash && " "}${letter.toUpperCase()}`);

    try {
      const destination = await buildFromAi(slug, name);
      await store.save(destination);
      return { ...destination, isCurated: false };
    } catch (error) {
      if (!fallback) throw error;
      console.error(`Using the curated list for ${name}:`, error.message);
    }

    const inArea = (match) => isInside(match, fallback.area);
    const subPlaces = fallback.subPlaces.map((place) => ({ id: slugify(place.name), ...place }));
    return { slug, name, subPlaces: await addDetails(subPlaces, inArea), isCurated: true };
  };

  // Someone who presses Retry, or two people asking at once, wait for the same search
  // instead of paying for a second one.
  const running = new Map();

  // -> { slug, name, subPlaces, isCurated }
  const explore = (slug) => {
    if (!running.has(slug)) {
      running.set(
        slug,
        find(slug).finally(() => running.delete(slug))
      );
    }
    return running.get(slug);
  };

  return { explore };
};

module.exports = { createDestinationExplorer };
