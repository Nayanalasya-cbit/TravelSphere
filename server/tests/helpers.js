// Shared fakes. Nothing here touches the network.
const place = (name, changes) => ({
  name,
  category: "sight",
  priority: 3,
  durationMinutes: 90,
  estimatedCost: 100,
  notes: "",
  ...changes,
});

// Each entry answers one Gemini call: a number is an HTTP error, anything else is the answer.
const fakeGemini = (answers) => {
  const prompts = [];

  globalThis.fetch = async (url, options) => {
    prompts.push(JSON.parse(options.body).contents[0].parts[0].text);
    const answer = answers.shift();
    if (typeof answer === "number") {
      return new Response(JSON.stringify({ error: { message: "failed" } }), { status: answer });
    }
    const text = typeof answer === "string" ? answer : JSON.stringify(answer);
    return new Response(
      JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: "STOP" }] })
    );
  };

  return prompts;
};

module.exports = { place, fakeGemini };
