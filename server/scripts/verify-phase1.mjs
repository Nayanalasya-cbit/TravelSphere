// Checks every Phase 1 server fix against a running LOCAL server.
//   Terminal 1: npm start        Terminal 2: npm run verify
// It adds two throwaway users to the database in MONGO_URL, so point that at a
// development database. It never uploads to Cloudinary or calls Gemini.

const BASE = (process.env.BASE_URL || "http://localhost:5000").replace(/\/$/, "");

if (!["localhost", "127.0.0.1"].includes(new URL(BASE).hostname)) {
  console.error("Refusing to run: BASE_URL must be a local server.");
  process.exit(1);
}

const stamp = Date.now();
const password = "correct-horse-9";
const emailA = `verify-a-${stamp}@example.com`;
const emailB = `verify-b-${stamp}@example.com`;
const image = "https://res.cloudinary.com/demo/image/upload/sample.jpg";
const trip = { title: "Goa", destination: "Goa", description: "Beaches", budget: 15000, days: 3 };

let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  -> ${JSON.stringify(detail)}`}`);
};

const send = async (method, path, { body, token, headers } = {}) => {
  const isForm = body instanceof FormData;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body && !isForm && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: isForm || typeof body === "string" ? body : body && JSON.stringify(body),
  });
  const text = await res.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {
    // Not JSON: keep the raw text.
  }
  return { status: res.status, text, data };
};

const imageForm = (bytes, type, name) => {
  const form = new FormData();
  form.append("image", new Blob([bytes], { type }), name);
  return form;
};

const run = async () => {
  let r;

  console.log("\nAuth");
  r = await send("POST", "/api/auth/register", { body: { name: "A", email: emailA.toUpperCase(), password } });
  check("register works", r.status === 201, r);
  check("register does not return the password hash", !/password"|\$2[aby]\$/.test(r.text), r);
  check("email is stored in lowercase", r.data.user?.email === emailA, r);
  r = await send("POST", "/api/auth/register", { body: { name: "A", email: emailA, password } });
  check("same email in another case is a duplicate (409)", r.status === 409, r);
  r = await send("POST", "/api/auth/register", { body: { name: "A", email: `x${emailA}` } });
  check("missing password is 400, not 500", r.status === 400, r);
  r = await send("POST", "/api/auth/login", { body: { email: { $ne: null }, password } });
  check("$ne operator in login is rejected", r.status === 400 && !r.data.token, r);
  r = await send("POST", "/api/auth/login", { body: { email: emailA, password: "wrong" } });
  const wrongPassword = r;
  r = await send("POST", "/api/auth/login", { body: { email: `nobody-${emailA}`, password } });
  check(
    "wrong password and unknown email look the same (401)",
    r.status === 401 && r.text === wrongPassword.text,
    r
  );
  r = await send("POST", "/api/auth/login", { body: { email: emailA, password } });
  const tokenA = r.data.token;
  check("login works", r.status === 200 && Boolean(tokenA), r);
  await send("POST", "/api/auth/register", { body: { name: "B", email: emailB, password } });
  const tokenB = (await send("POST", "/api/auth/login", { body: { email: emailB, password } })).data.token;
  r = await send("GET", "/api/users/profile", { token: tokenA });
  check("Authorization: Bearer <token> works", r.status === 200 && r.data.email === emailA, r);
  check("profile does not return the password hash", !/password"/.test(r.text), r);
  r = await send("GET", "/api/users/profile", { token: "bad.token" });
  check("bad token is 401", r.status === 401, r);

  console.log("\nTrips");
  r = await send("GET", "/api/trips");
  check("public trip list is gone (404)", r.status === 404, r);
  r = await send("POST", "/api/trips", { token: tokenA, body: { ...trip, image } });
  const id = r.data.trip?._id;
  const owner = r.data.trip?.createdBy;
  check("create works, budget and days are saved", r.status === 201 && r.data.trip.budget === 15000 && r.data.trip.days === 3, r);
  for (const [label, change] of [
    ["budget 'abc'", { budget: "abc" }],
    ["budget -5", { budget: -5 }],
    ["days 2.5", { days: 2.5 }],
    ["blank title", { title: "   " }],
  ]) {
    r = await send("POST", "/api/trips", { token: tokenA, body: { ...trip, ...change } });
    check(`create rejects ${label} (400)`, r.status === 400, r);
  }
  r = await send("PUT", `/api/trips/${id}`, { token: tokenA, body: { title: "" } });
  check("update cannot blank the title (400)", r.status === 400, r);
  r = await send("PUT", `/api/trips/${id}`, { token: tokenA, body: { createdBy: "a".repeat(24) } });
  check("update cannot change createdBy (400)", r.status === 400, r);
  r = await send("PUT", `/api/trips/${id}`, { token: tokenA, body: { title: "Goa 2" } });
  check(
    "update without a photo keeps the photo and owner",
    r.status === 200 && r.data.trip.title === "Goa 2" && r.data.trip.image === image && r.data.trip.createdBy === owner,
    r
  );
  r = await send("PUT", `/api/trips/${id}`, { token: tokenB, body: { title: "Hacked" } });
  check("another user cannot update the trip (403)", r.status === 403, r);
  r = await send("DELETE", `/api/trips/${id}`, { token: tokenB });
  check("another user cannot delete the trip (403)", r.status === 403, r);
  r = await send("PUT", "/api/trips/xyz", { token: tokenA, body: { title: "x" } });
  check("bad trip ID is 400 with no internal details", r.status === 400 && !/Cast|ObjectId/.test(r.text), r);
  r = await send("DELETE", `/api/trips/${id}`, { token: tokenA });
  check("owner can delete the trip", r.status === 200, r);

  console.log("\nUploads");
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(6 * 1024 * 1024),
  ]);
  r = await send("POST", "/api/upload", { body: imageForm("x", "image/png", "a.png") });
  check("anonymous upload is 401", r.status === 401, r);
  r = await send("POST", "/api/upload", { token: tokenA, body: imageForm("MZ", "application/x-msdownload", "a.exe") });
  check(".exe is 415", r.status === 415, r);
  r = await send("POST", "/api/upload", { token: tokenA, body: imageForm("MZ", "image/png", "a.png") });
  check(".exe disguised as PNG is 415", r.status === 415, r);
  r = await send("POST", "/api/upload", { token: tokenA, body: imageForm(png, "image/png", "big.png") });
  check("6 MB image is 413", r.status === 413, r);
  r = await send("POST", "/api/upload", { token: tokenA, body: new FormData() });
  check("missing file is 400, not 500", r.status === 400, r);

  console.log("\nErrors and AI input");
  r = await send("POST", "/api/auth/login", { body: "{bad json", headers: { "Content-Type": "application/json" } });
  check("broken JSON is 400 with no stack trace", r.status === 400 && !/at |node_modules/.test(r.text), r);
  r = await send("POST", "/api/ai/itinerary", { token: tokenA, body: { destination: "Goa", budget: 1000, days: 0 } });
  check("AI rejects 0 days (400)", r.status === 400, r);

  console.log("\nRate limit");
  let last;
  for (let i = 0; i < 11; i += 1) {
    last = await send("POST", "/api/auth/login", { body: { email: emailB, password: "wrong" } });
  }
  check("11th failed login for one account is 429", last.status === 429, last);

  console.log(failed === 0 ? "\nAll checks passed." : `\n${failed} check(s) failed.`);
  process.exitCode = failed === 0 ? 0 : 1;
};

run().catch((error) => {
  console.error(`\nCould not finish: ${error.message}. Is the server running at ${BASE}?`);
  process.exitCode = 1;
});
