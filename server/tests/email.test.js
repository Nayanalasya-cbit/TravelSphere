const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { sendEmail, missingSettings } = require("../services/email");

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
  delete process.env.BREVO_API_KEY;
  delete process.env.EMAIL_FROM;
});

const answerWith = (status, body) => {
  process.env.BREVO_API_KEY = "secret-key";
  process.env.EMAIL_FROM = "me@example.com";
  globalThis.fetch = async () => new Response(JSON.stringify(body), { status });
};
const mail = { to: "you@example.com", subject: "s", text: "t", html: "h" };

test("names the missing settings", () => {
  assert.deepEqual(missingSettings(), ["BREVO_API_KEY", "EMAIL_FROM"]);
});

test("returns Brevo's message id", async () => {
  answerWith(201, { messageId: "<1@brevo>" });
  assert.equal(await sendEmail(mail), "<1@brevo>");
});

for (const [name, status, body, fix] of [
  ["a wrong key", 401, { message: "Key not found" }, /API key is wrong/],
  ["a blocked IP address", 401, { message: "unrecognised IP address" }, /Authorized IPs/],
  ["an unverified sender", 400, { message: "sender is not valid" }, /not a verified sender/],
]) {
  test(`explains ${name}, without leaking the key`, async () => {
    answerWith(status, body);
    await assert.rejects(sendEmail(mail), (error) => {
      assert.match(error.message, fix);
      assert.ok(!error.message.includes("secret-key"));
      return true;
    });
  });
}
