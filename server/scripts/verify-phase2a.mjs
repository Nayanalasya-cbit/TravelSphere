// Checks Phase 2A against a running LOCAL server, including ONE real Gemini call.
//   Terminal 1: npm start        Terminal 2: npm run verify:2a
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
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
};

const stop = { name: "Baga Beach", category: "sight", durationMinutes: 120, estimatedCost: 0, notes: "" };
const itinerary = {
  days: [
    { title: "Beaches", stops: [stop, { ...stop, name: "Fort Aguada" }] },
    { title: "Rest day", stops: [] },
  ],
};
const trip = { title: "Goa", destination: "Goa", description: "Beaches", budget: 15000, days: 2 };

const run = async () => {
  let r;
  const user = { email: `verify-2a-${Date.now()}@example.com`, password: "correct-horse-9" };
  await send("POST", "/api/auth/register", { name: "Verify", ...user });
  token = (await send("POST", "/api/auth/login", user)).data.token;
  check("logged in", Boolean(token));

  console.log("\nSaved itineraries");
  r = await send("POST", "/api/trips", trip);
  check("a trip without an itinerary still works, currency is INR", r.status === 201 && r.data.trip.itinerary === null && r.data.trip.currency === "INR", r);
  const plainId = r.data.trip?._id;
  r = await send("POST", "/api/trips", { ...trip, currency: "USD", itinerary });
  const id = r.data.trip?._id;
  check("a trip saves with an itinerary", r.status === 201, r);
  r = await send("GET", "/api/trips/my-trips");
  const saved = r.data.find((item) => item._id === id);
  check(
    "it loads back unchanged, in the same order",
    saved?.currency === "USD" && saved.itinerary.days[0].stops.map((s) => s.name).join() === "Baga Beach,Fort Aguada",
    saved
  );
  r = await send("PUT", `/api/trips/${id}`, { title: "Goa 2" });
  check("editing only the title keeps the itinerary", r.data.trip?.itinerary?.days.length === 2, r);
  const edited = structuredClone(itinerary);
  edited.days[0].stops.reverse();
  r = await send("PUT", `/api/trips/${id}`, { itinerary: edited });
  check("reordered stops are saved", r.data.trip?.itinerary.days[0].stops[0].name === "Fort Aguada", r);
  r = await send("PUT", `/api/trips/${id}`, { days: 3 });
  check("changing days without changing the plan is 400", r.status === 400, r);
  for (const [label, change] of [
    ["negative cost", { estimatedCost: -1 }],
    ["zero duration", { durationMinutes: 0 }],
    ["unknown category", { category: "x" }],
    ["unknown field", { hacked: true }],
  ]) {
    const bad = { days: [{ title: "A", stops: [{ ...stop, ...change }] }, itinerary.days[1]] };
    r = await send("PUT", `/api/trips/${id}`, { itinerary: bad });
    check(`rejects a stop with ${label} (400)`, r.status === 400, r);
  }
  r = await send("PUT", `/api/trips/${id}`, { itinerary: null });
  check("the itinerary can be removed", r.status === 200 && r.data.trip.itinerary === null, r);

  console.log("\nReal Gemini call (can take up to 80 seconds)");
  r = await send("POST", "/api/ai/itinerary", { destination: "Goa", budget: 20000, currency: "INR", days: 7 });
  const plan = r.data.itinerary;
  check("7 days requested, 7 structured days returned", r.status === 200 && plan.days.length === 7, r);
  if (plan) {
    plan.days.forEach((day, i) =>
      console.log(`      Day ${i + 1}: ${day.title} - ${day.stops.map((s) => s.name).join(", ")}`)
    );
    r = await send("POST", "/api/trips", { ...trip, days: 7, itinerary: plan });
    check("the generated plan can be saved", r.status === 201, r);
    if (r.data.trip) await send("DELETE", `/api/trips/${r.data.trip._id}`);
  }

  await send("DELETE", `/api/trips/${id}`);
  await send("DELETE", `/api/trips/${plainId}`);

  console.log(failed === 0 ? "\nAll checks passed." : `\n${failed} check(s) failed.`);
  process.exitCode = failed === 0 ? 0 : 1;
};

run().catch((error) => {
  console.error(`\nCould not finish: ${error.message}. Is the server running at ${BASE}?`);
  process.exitCode = 1;
});
