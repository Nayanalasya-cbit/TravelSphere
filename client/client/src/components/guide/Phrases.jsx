import { useState } from "react";
import { canSpeak, speak } from "../../utils/speech";

// guide: needs language, languageCode, isEnglish and phrases.
function Phrases({ guide }) {
  const { language, languageCode, isEnglish, phrases } = guide;
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState("");

  const words = search.trim().toLowerCase();
  const shown = phrases.filter((phrase) =>
    [phrase.meaning, phrase.local, phrase.pronunciation].some((text) =>
      text.toLowerCase().includes(words)
    )
  );

  const listen = async (text) => {
    setNotice("");
    if (!(await speak(text, languageCode))) {
      setNotice(
        `This device has no voice for ${language}. You can add one in its language or speech settings.`
      );
    }
  };

  const copy = async (text) => {
    setNotice("");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
    } catch {
      setNotice("Copying is blocked in this browser. Select the text instead.");
    }
  };

  return (
    <div className="phrasebook">
      {isEnglish && (
        <p className="message">
          English is already spoken here, so this shows local slang and transport words instead.
        </p>
      )}

      <label className="field">
        Search phrases
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
      </label>
      {notice && <p className="message warning" role="status">{notice}</p>}
      {shown.length === 0 && <p>No phrase matches.</p>}

      <ul>
        {shown.map((phrase) => (
          <li key={`${phrase.meaning}-${phrase.local}`}>
            <div>
              {!isEnglish && <p className="muted">{phrase.meaning}</p>}
              <p className="phrase-local" lang={languageCode}>{phrase.local}</p>
              <p>{isEnglish ? phrase.meaning : phrase.pronunciation}</p>
            </div>
            <div className="button-row">
              {canSpeak() && (
                <button
                  type="button"
                  className="text-button"
                  aria-label={`Listen to ${phrase.local}`}
                  onClick={() => listen(phrase.local)}
                >
                  Listen
                </button>
              )}
              <button
                type="button"
                className="text-button"
                aria-label={`Copy ${phrase.local}`}
                onClick={() => copy(phrase.local)}
              >
                {copied === phrase.local ? "Copied" : "Copy"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Phrases;
