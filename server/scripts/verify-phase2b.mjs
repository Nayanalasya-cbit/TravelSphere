// Checks Phase 2B against a running LOCAL server. Makes real Gemini and map calls.
//   Terminal 1: npm start        Terminal 2: npm run verify:2b
// It adds one throwaway user to the database in MONGO_URL.

const BASE = (process.env.BASE_URL || "http://localhost:5000").replace(/\/$/, "");

if (!["localhost", "127.0.0.1"].includes(new URL(BASE).hostname)) {
  console.error("Refusing to run: BASE_URL must be a local server.");
  process.exit(1);
}

let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  -> ${JSON.stringify(detail)}`}`);
};

let token;
const send = async (method, path, body) => {
  const start = Date.now();
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json(), seconds: (Date.now() - start) / 1000 };
};

const stopsOf = (itinerary) => itinerary.days.flatMap((day) => day.stops);

const run = async () => {
  let r;
  const user = { email: `verify-2b-${Date.now()}@example.com`, password: "correct-horse-9" };
  await send("POST", "/api/auth/register", { name: "Verify", ...user });
  token = (await send("POST", "/api/auth/login", user)).data.token;
  check("logged in", Boolean(token));

  const request = { destination: "Goa", budget: 20000, currency: "INR", days: 3 };
  r = await send("POST", "/api/ai/itinerary", { ...request, days: 15 });
  check("AI planning rejects more than 14 days (400)", r.status === 400, r);
  r = await send("POST", "/api/ai/itinerary", { ...request, destination: "Qzxvwkjhqzx" });
  check("an unknown destination is 422", r.status === 422, r);

  console.log("\nReal plan for 3 days in Goa (the first time can take up to 2 minutes)");
  r = await send("POST", "/api/ai/itinerary", request);
  check("a plan is returned", r.status === 200 && r.data.itinerary.days.length === 3, r);
  if (r.status !== 200) throw new Error("no plan to continue with");

  const { itinerary, skipped } = r.data;
  const stops = stopsOf(itinerary);
  const located = stops.filter((stop) => stop.location).length;
  const cost = stops.reduce((sum, stop) => sum + stop.estimatedCost, 0);

  itinerary.days.forEach((day, i) =>
    console.log(
      `      Day ${i + 1}: ${day.stops
        .map((s) => `${s.name}${s.location ? "" : " (not confirmed)"}`)
        .join(" -> ")}`
    )
  );
  const notFound = skipped.filter((s) => s.reason === "not_found").map((s) => s.name);
  console.log(`      Not on the map: ${notFound.join(", ") || "none"}`);
  console.log(`      Took ${r.seconds.toFixed(0)} s`);

  check(`most stops are confirmed on the map (${located} of ${stops.length})`, located / stops.length >= 0.5, skipped);
  check(`the plan is within budget (${cost} of ${request.budget})`, cost <= request.budget, cost);

  const first = r.seconds;
  r = await send("POST", "/api/ai/itinerary", request);
  console.log(`      Second plan took ${r.seconds.toFixed(0)} s (first: ${first.toFixed(0)} s) thanks to saved lookups`);

  console.log("\nOptimize an existing plan");
  const shuffled = {
    days: itinerary.days.map((day, i) => ({
      title: day.title,
      stops: stops.filter((_, index) => index % itinerary.days.length === i),
    })),
  };
  r = await send("POST", "/api/ai/optimize", { destination: "Goa", itinerary: shuffled });
  const travel = r.data.travelMinutes;
  check("no stop is lost", r.status === 200 && stopsOf(r.data.itinerary).length === stops.length, r);
  check(`travel does not go up (${travel?.before} -> ${travel?.after} min)`, travel?.after <= travel?.before, travel);

  r = await send("POST", "/api/trips", {
    title: "Goa",
    description: "Verify",
    ...request,
    itinerary: r.data.itinerary,
  });
  check("the plan saves with its locations", r.status === 201 && stopsOf(r.data.trip.itinerary).some((s) => s.location?.lat), r);
  if (r.data.trip) await send("DELETE", `/api/trips/${r.data.trip._id}`);

  console.log(failed === 0 ? "\nAll checks passed." : `\n${failed} check(s) failed.`);
  process.exitCode = failed === 0 ? 0 : 1;
};

run().catch((error) => {
  console.error(`\nCould not finish: ${error.message}. Is the server running at ${BASE}?`);
  process.exitCode = 1;
});
