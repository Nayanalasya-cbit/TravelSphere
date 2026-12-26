// Compares AI-only planning with AI + map + optimizer on fixed trips.
//   npm run eval                 first 8 trips
//   npm run eval -- --limit 20   more trips
//   npm run eval -- --fresh      ignore saved answers and ask Gemini again
//
// Answers and map lookups are saved in eval/recordings.json, so a re-run costs
// nothing and gives the same result. A stopped run continues where it ended.
// Needs GEMINI_API_KEY. Does not use MongoDB.
//
// Map lookups follow https://operations.osmfoundation.org/policies/nominatim/:
// one per second and cached. Run this by hand only, never in CI or on a schedule.
const fs = require("node:fs");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const { createGeocoder } = require("../services/geocoder");
const { createItineraryGenerator } = require("../services/itineraryGenerator");
const { getModelName } = require("../services/geminiClient");
const { optimize } = require("../services/optimizer");
const { suggestPlaces } = require("../services/placeSuggester");
const { planWithLlmOnly } = require("./llmOnlyPlanner");
const { measurePlan, summarize } = require("./metrics");
const cases = require("./cases");

const RECORDINGS = path.join(__dirname, "recordings.json");
const REPORT = path.join(__dirname, "REPORT.md");
const DEFAULT_LIMIT = 8;

const args = process.argv.slice(2);
const fresh = args.includes("--fresh");
const limitText = args.includes("--limit") ? args[args.indexOf("--limit") + 1] : DEFAULT_LIMIT;
const limit = Number(limitText);

if (!Number.isInteger(limit) || limit < 1) {
  console.error("--limit needs a whole number, for example: npm run eval -- --limit 12");
  process.exit(1);
}

const recordings = fs.existsSync(RECORDINGS)
  ? JSON.parse(fs.readFileSync(RECORDINGS, "utf8"))
  : { answers: {}, places: {} };

const saveRecordings = () =>
  fs.writeFileSync(RECORDINGS, `${JSON.stringify(recordings, null, 1)}\n`);

// Runs an AI call once per trip, then reuses the saved answer.
const recorded = (kind, call) => async (request) => {
  const key = JSON.stringify([kind, getModelName(), request]);

  if (fresh || !recordings.answers[key]) {
    recordings.answers[key] = await call(request);
    saveRecordings();
  }
  return recordings.answers[key];
};

const geocoder = createGeocoder({
  cache: {
    getMany: async (keys) =>
      new Map(keys.filter((k) => k in recordings.places).map((k) => [k, recordings.places[k]])),
    set: async (key, result) => {
      recordings.places[key] = result;
      saveRecordings();
    },
  },
});

const askLlmOnly = recorded("llm-only", planWithLlmOnly);
const { generateItinerary } = createItineraryGenerator({
  suggestPlaces: recorded("suggestions", suggestPlaces),
  geocoder,
  lookupBudgetMs: Infinity,
});

const locateStops = async (destination, itinerary) => {
  const center = await geocoder.locateDestination(destination);
  const names = itinerary.days.flatMap((day) => day.stops.map((stop) => stop.name));
  const lookups = await geocoder.locatePlaces(destination, center, names, Infinity);

  if ([...lookups.values()].some(({ status }) => status === "not_checked")) {
    throw new Error("The map service did not answer. Run the command again later.");
  }

  return itinerary.days.map((day) =>
    day.stops.map((stop) => ({ ...stop, location: lookups.get(stop.name).location ?? null }))
  );
};

const evaluate = async ({ id, request }) => {
  const aiDays = await locateStops(request.destination, await askLlmOnly(request));

  // Same places for both, so the only difference is who arranged them.
  const sameBefore = aiDays.map((day) => day.filter((stop) => stop.location));
  const places = sameBefore.flat();
  let next = 0;
  const initialDays = sameBefore.map((day) => day.map(() => next++));
  const sameAfter = optimize({ places, initialDays }).days;

  const { itinerary, skipped } = await generateItinerary(request);
  if (skipped.some(({ reason }) => reason === "not_checked")) {
    throw new Error("The map service did not answer. Run the command again later.");
  }

  const measure = (days) => measurePlan(days, request.budget);
  return {
    id,
    aiOnly: measure(aiDays),
    full: measure(itinerary.days.map((day) => day.stops)),
    sameBefore: measure(sameBefore),
    sameAfter: measure(sameAfter),
  };
};

const percent = (value) => `${(value * 100).toFixed(0)}%`;
const minutes = (value) => `${value.toFixed(0)} min`;

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

const formatChange = (saved) =>
  Math.round(saved * 100) === 0 ? "0%" : `${saved > 0 ? "-" : "+"}${percent(Math.abs(saved))}`;

// One row per trip, so a single unusual trip can't hide behind the total.
const compareTrips = (results) =>
  results.map(({ id, sameBefore, sameAfter }) => ({
    id,
    before: sameBefore.travelMinutes,
    after: sameAfter.travelMinutes,
    saved: sameBefore.travelMinutes ? 1 - sameAfter.travelMinutes / sameBefore.travelMinutes : 0,
  }));

const writeReport = (results, failed) => {
  const get = (key) => summarize(results.map((result) => result[key]));
  const [aiOnly, full, before, after] = ["aiOnly", "full", "sameBefore", "sameAfter"].map(get);
  const saved = before.travelPerDay > 0 ? 1 - after.travelPerDay / before.travelPerDay : 0;

  const trips = compareTrips(results);
  const improved = trips.filter(({ before: b, after: a }) => a < b).length;
  const rows = trips.map(
    (trip) =>
      `| ${trip.id} | ${minutes(trip.before)} | ${minutes(trip.after)} | ${formatChange(trip.saved)} |`
  );

  const report = `# Itinerary evaluation

${results.length} trips, model \`${getModelName()}\`, ${new Date().toISOString().slice(0, 10)}.${
    failed.length ? ` Not finished: ${failed.join(", ")}.` : ""
  }

## 1. Same places, different arrangement

The AI's own places, first in the AI's order and then arranged by the optimizer.
This isolates the effect of the algorithm.

| | AI order | Optimizer |
|---|---|---|
| Travel per day | ${minutes(before.travelPerDay)} | ${minutes(after.travelPerDay)} |
| Days over 10 hours | ${percent(before.overlongDayShare)} | ${percent(after.overlongDayShare)} |

**Change in daily travel: ${formatChange(saved)}** over all trips.
Typical (median) trip: ${formatChange(median(trips.map((trip) => trip.saved)))}. Trips with less travel: ${improved} of ${trips.length}.

| Trip | AI order, total travel | Optimizer | Change |
|---|---|---|---|
${rows.join("\n")}

## 2. Whole pipeline

Different places are chosen here, so compare travel per leg, not per day.

| | AI only | AI + map + optimizer |
|---|---|---|
| Stops found on the map | ${percent(aiOnly.confirmedShare)} | ${percent(full.confirmedShare)} |
| Trips over budget | ${aiOnly.overBudgetTrips} of ${aiOnly.trips} | ${full.overBudgetTrips} of ${full.trips} |
| Days over 10 hours | ${percent(aiOnly.overlongDayShare)} | ${percent(full.overlongDayShare)} |
| Stops per day | ${aiOnly.stopsPerDay.toFixed(1)} | ${full.stopsPerDay.toFixed(1)} |
| Travel per leg | ${minutes(aiOnly.travelPerLeg)} | ${minutes(full.travelPerLeg)} |

## How to read this

- Travel times are estimates from straight-line distance, the same for every column.
  The optimizer minimises this same estimate.
- "Not on the map" does not prove a place is invented. OpenStreetMap misses some real
  places, mostly small cafes.
- The pipeline removes unconfirmed places and enforces budget and day length, so good
  scores there show that the rules work, not that the trips are more enjoyable.
- Costs and visit times are the AI's own guesses.

Map data © OpenStreetMap contributors.
`;

  fs.writeFileSync(REPORT, report);
  console.log(`\n${report}\nSaved to eval/REPORT.md`);
};

const run = async () => {
  const selected = cases.slice(0, limit);
  const results = [];
  const failed = [];

  console.log(`Evaluating ${selected.length} trips. The first run takes about a minute per trip.\n`);

  for (const [index, testCase] of selected.entries()) {
    try {
      results.push(await evaluate(testCase));
      console.log(`[${index + 1}/${selected.length}] ${testCase.id}: done`);
    } catch (error) {
      failed.push(testCase.id);
      console.log(`[${index + 1}/${selected.length}] ${testCase.id}: FAILED - ${error.message}`);
    }
  }

  if (results.length === 0) {
    console.error("\nNo trip finished, so there is no report.");
    process.exitCode = 1;
    return;
  }
  writeReport(results, failed);
};

run();
