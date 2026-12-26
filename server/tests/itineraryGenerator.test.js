const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createItineraryGenerator } = require("../services/itineraryGenerator");
const { itinerarySchema } = require("../validation/schemas");
const { place } = require("./helpers");

const REQUEST = { destination: "Goa", budget: 20000, currency: "INR", days: 2 };
const suggestions = Array.from({ length: 8 }, (_, i) => place(`Place ${i}`));

// statusOf(name, index) decides what the fake map says about each place.
const createGenerator = ({ places = suggestions, center = { lat: 15, lon: 74 }, statusOf }) => {
  let suggestCalls = 0;
  const generator = createItineraryGenerator({
    suggestPlaces: async () => {
      suggestCalls += 1;
      return places;
    },
    geocoder: {
      locateDestination: async () => center,
      locatePlaces: async (destination, area, names) =>
        new Map(
          names.map((name, i) => {
            const status = statusOf ? statusOf(name, i) : "found";
            return [
              name,
              status === "found"
                ? { status, location: { lat: 15 + i * 0.01, lon: 74 }, osmId: `node/${i}` }
                : { status },
            ];
          })
        ),
    },
  });
  return { ...generator, suggestCalls: () => suggestCalls };
};

const allStops = (itinerary) => itinerary.days.flatMap((day) => day.stops);

test("returns a plan that passes the save validation", async () => {
  const { itinerary } = await createGenerator({}).generateItinerary(REQUEST);
  assert.ok(itinerarySchema.safeParse(itinerary).success);
  assert.equal(itinerary.days.length, 2);
  assert.ok(allStops(itinerary).every((stop) => stop.location));
});

test("leaves out places that are not on the map and says so", async () => {
  const generator = createGenerator({
    statusOf: (name) => (name === "Place 0" ? "not_found" : "found"),
  });
  const { itinerary, skipped } = await generator.generateItinerary(REQUEST);
  assert.ok(!allStops(itinerary).some((stop) => stop.name === "Place 0"));
  assert.ok(skipped.some((s) => s.name === "Place 0" && s.reason === "not_found"));
});

test("still plans, without locations, when the map service is down", async () => {
  const { itinerary } = await createGenerator({
    center: undefined,
    statusOf: () => "not_checked",
  }).generateItinerary(REQUEST);
  assert.ok(allStops(itinerary).length > 0);
  assert.ok(allStops(itinerary).every((stop) => stop.location === null));
});

test("rejects an unknown destination before calling the AI", async () => {
  const generator = createGenerator({ center: null });
  await assert.rejects(generator.generateItinerary(REQUEST), { status: 422 });
  assert.equal(generator.suggestCalls(), 0);
});

test("says so when nothing fits the budget", async () => {
  await assert.rejects(createGenerator({}).generateItinerary({ ...REQUEST, budget: 1 }), {
    status: 422,
  });
});

test("optimizing keeps all stops, fills in locations, and never adds travel", async () => {
  const toStop = ({ priority, ...stop }) => ({ ...stop, location: null });
  const itinerary = {
    days: [
      { title: "Mine", stops: [suggestions[0], suggestions[5], suggestions[1]].map(toStop) },
      { title: "Free", stops: [] },
      { title: "Also mine", stops: [suggestions[6], suggestions[2], suggestions[7]].map(toStop) },
    ],
  };
  const result = await createGenerator({}).optimizeItinerary({ destination: "Goa", itinerary });

  assert.equal(allStops(result.itinerary).length, 6);
  assert.equal(result.itinerary.days[1].title, "Free");
  assert.ok(allStops(result.itinerary).every((stop) => stop.location));
  assert.ok(result.travelMinutes.after <= result.travelMinutes.before);
});
