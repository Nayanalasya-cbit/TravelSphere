import { useEffect, useRef, useState } from "react";
import { ALLERGENS, CARDS } from "../../utils/allergyCards";

// A card to show in a restaurant. languageCode: what is spoken there, such as "ja-JP".
function AllergyCard({ languageCode, language, onClose }) {
  const dialogRef = useRef(null);
  const local = languageCode.split("-")[0];
  const [code, setCode] = useState(local in CARDS ? local : "en");
  const [chosen, setChosen] = useState([]);
  const card = CARDS[code];

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const toggle = (key) =>
    setChosen((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key]
    );

  return (
    <dialog
      ref={dialogRef}
      className="dialog allergy-dialog"
      aria-labelledby="allergy-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id="allergy-title">Allergy card</h2>

      <fieldset>
        <legend>What are you allergic to?</legend>
        <div className="chips">
          {ALLERGENS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className="chip"
              aria-pressed={chosen.includes(key)}
              onClick={() => toggle(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="field">
        Language
        <select value={code} onChange={(e) => setCode(e.target.value)}>
          {Object.entries(CARDS).map(([key, { language: name }]) => (
            <option key={key} value={key}>{name}</option>
          ))}
        </select>
      </label>
      {!(local in CARDS) && (
        <p className="message warning">
          There is no card in {language} yet. Ask your hotel to write one for you.
        </p>
      )}

      {chosen.length > 0 ? (
        <div className="allergy-card" lang={code}>
          <p>{card.intro}</p>
          <ul>
            {ALLERGENS.map(({ key, label, sign }, i) =>
              chosen.includes(key) ? (
                <li key={key}>
                  <span aria-hidden="true">{sign}</span>
                  <strong>{card.names[i]}</strong>
                  {code !== "en" && <small lang="en">{label}</small>}
                </li>
              ) : null
            )}
          </ul>
          <p>{card.question}</p>
          {code !== "en" && (
            <p className="card-english" lang="en">
              {CARDS.en.intro} {CARDS.en.question}
            </p>
          )}
        </div>
      ) : (
        <p className="muted">Choose at least one to see the card.</p>
      )}

      {code !== "en" && !card.checked && (
        <p className="message warning">
          A native speaker has not checked this text yet. Ask someone at your hotel to read it
          before you rely on it.
        </p>
      )}
      <p className="hint">
        A card doesn&apos;t replace your medicine or your doctor&apos;s advice. Kitchens can still mix
        ingredients.
      </p>
      <button type="button" className="button" onClick={onClose}>Close</button>
    </dialog>
  );
}

export default AllergyCard;
