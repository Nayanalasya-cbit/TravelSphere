// Sends email through Brevo's web API, because free Render services block SMTP.
// https://developers.brevo.com/docs/send-a-transactional-email
const API_URL = "https://api.brevo.com/v3/smtp/email";
const TIMEOUT_MS = 10_000;

const missingSettings = () => ["BREVO_API_KEY", "EMAIL_FROM"].filter((name) => !process.env[name]);
const isEmailConfigured = () => missingSettings().length === 0;

// Brevo's own message is short, so add what usually fixes it.
const explain = (status, body) => {
  if (status === 401) {
    return /\bip\b/i.test(body)
      ? "Brevo blocked this server's IP address. Authorize it in Brevo, under Security > Authorized IPs."
      : "The API key is wrong or not confirmed. Create a v3 API key, not an SMTP key, and check your inbox for a mail from Brevo about a new IP address.";
  }
  if (status === 400 && /sender/i.test(body)) {
    return `EMAIL_FROM (${process.env.EMAIL_FROM}) is not a verified sender. Add and verify it in Brevo, under Senders.`;
  }
  if (status === 402 || status === 429) return "The daily email limit is used up, or requests came too fast.";
  if (status === 403) return "The Brevo account is not activated for sending yet. Contact Brevo support.";
  return "See Brevo's message above.";
};

// Resolves with Brevo's message id. Throws an error that says what to fix.
const sendEmail = async ({ to, subject, text, html }) => {
  let res;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: { name: "TravelSphere", email: process.env.EMAIL_FROM },
        to: [{ email: to }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error(`Could not reach Brevo: ${error.message}`);
  }

  const body = await res.text();
  if (!res.ok) {
    throw new Error(`Brevo answered ${res.status}: ${body.slice(0, 300)}\n  Fix: ${explain(res.status, body)}`);
  }

  return JSON.parse(body).messageId;
};

module.exports = { isEmailConfigured, missingSettings, sendEmail };
