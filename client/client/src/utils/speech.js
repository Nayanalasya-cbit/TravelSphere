// Reads text aloud with the voices installed on this device.
export const canSpeak = () => "speechSynthesis" in window;

// The list is often empty at first and arrives a moment later.
const getVoices = () => {
  const voices = speechSynthesis.getVoices();
  if (voices.length > 0) return Promise.resolve(voices);

  return new Promise((resolve) => {
    const finish = () => resolve(speechSynthesis.getVoices());
    speechSynthesis.addEventListener("voiceschanged", finish, { once: true });
    setTimeout(finish, 1000);
  });
};

// Resolves to false when there is no voice for the language. Reading Malayalam with an
// English voice would only teach the wrong sounds.
export async function speak(text, languageCode) {
  const [language] = languageCode.split("-");
  const matches = (await getVoices()).filter(
    ({ lang }) => lang.replace("_", "-").split("-")[0] === language
  );
  if (matches.length === 0) return false;

  const speech = new SpeechSynthesisUtterance(text);
  speech.voice = matches.find(({ lang }) => lang.replace("_", "-") === languageCode) ?? matches[0];
  speech.lang = speech.voice.lang;
  speech.rate = 0.85;
  speechSynthesis.cancel(); // stop the previous phrase
  speechSynthesis.speak(speech);
  return true;
}
