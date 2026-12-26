// Sends one test email and prints exactly what went wrong, if anything.
//   npm run email:test -- you@example.com
require("dotenv").config({ quiet: true });
const { missingSettings, sendEmail } = require("../services/email");

const to = process.argv[2];

const run = async () => {
  if (!to?.includes("@")) throw new Error("Add your address: npm run email:test -- you@example.com");

  const missing = missingSettings();
  if (missing.length > 0) throw new Error(`Add ${missing.join(" and ")} to server/.env first.`);

  const messageId = await sendEmail({
    to,
    subject: "TravelSphere test email",
    text: "Email works. Password reset links will arrive like this one.",
    html: "<p>Email works. Password reset links will arrive like this one.</p>",
  });
  console.log(`Brevo accepted the email (${messageId}). Check ${to}, and the spam folder.`);
};

run().catch((error) => {
  console.error(`Email test failed: ${error.message}`);
  process.exitCode = 1;
});
