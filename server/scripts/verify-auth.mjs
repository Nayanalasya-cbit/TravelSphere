// Checks password reset against a running LOCAL server.
//   Terminal 1: npm start        Terminal 2: npm run verify:auth
// Add the link from Terminal 1 to test the whole flow:
//   npm run verify:auth -- "http://localhost:5173/reset-password#token=..."
// It adds one throwaway user to the database in MONGO_URL.

const BASE = (process.env.BASE_URL || "http://localhost:5000").replace(/\/$/, "");

if (!["localhost", "127.0.0.1"].includes(new URL(BASE).hostname)) {
  console.error("Refusing to run: BASE_URL must be a local server.");
  process.exit(1);
}

const OLD_PASSWORD = "correct-horse-9";
const NEW_PASSWORD = "better-horse-10";

let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  -> ${JSON.stringify(detail)}`}`);
};

const post = async (path, body) => {
  const res = await fetch(`${BASE}/api/auth${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
};

const requestLink = async () => {
  const email = `verify-auth-${Date.now()}@example.com`;
  await post("/register", { name: "Verify", email, password: OLD_PASSWORD });

  const known = await post("/forgot-password", { email });
  const unknown = await post("/forgot-password", { email: `nobody-${email}` });
  check("a reset can be requested", known.status === 200, known);
  check(
    "unknown emails get the same answer",
    JSON.stringify(known) === JSON.stringify(unknown),
    unknown
  );

  let r = await post("/reset-password", { token: "0".repeat(64), password: NEW_PASSWORD });
  check("a made-up token is 400", r.status === 400, r);
  r = await post("/reset-password", { token: { $ne: null }, password: NEW_PASSWORD });
  check("a query operator as token is 400", r.status === 400, r);
  await post("/forgot-password", { email });
  await post("/forgot-password", { email });
  r = await post("/forgot-password", { email });
  check("the 4th request for one email is 429", r.status === 429, r);

  console.log("\nNow copy the LAST reset link from the server terminal and run:");
  console.log('  npm run verify:auth -- "<link>"');
};

const useLink = async (link) => {
  const token = new URL(link).hash.replace("#token=", "");

  let r = await post("/reset-password", { token, password: "short" });
  check("a short password is 400, and the link still works", r.status === 400, r);
  r = await post("/reset-password", { token, password: NEW_PASSWORD });
  check("the link sets a new password", r.status === 200, r);
  r = await post("/reset-password", { token, password: NEW_PASSWORD });
  check("the link can't be used again", r.status === 400, r);
};

const link = process.argv[2];

(link ? useLink(link) : requestLink())
  .then(() => {
    console.log(failed === 0 ? "\nAll checks passed." : `\n${failed} check(s) failed.`);
    process.exitCode = failed === 0 ? 0 : 1;
  })
  .catch((error) => {
    console.error(`\nCould not finish: ${error.message}. Is the server running at ${BASE}?`);
    process.exitCode = 1;
  });
