import { useId, useState } from "react";
import { placeQueries, searchPlaces, usePlaces } from "../utils/places";

const NOTHING = { start: 0, suggestions: [] };

const findSuggestions = (places, text) => {
  for (const { start, query } of placeQueries(text)) {
    const suggestions = searchPlaces(places, query);
    // Nothing to suggest once the name is complete.
    const isComplete = suggestions.length === 1 && suggestions[0] === query;
    if (suggestions.length > 0 && !isComplete) return { start, suggestions };
  }
  return NOTHING;
};

// A text field that suggests places while typing.
// onPick receives the place and where in the text it was being typed.
function SuggestField({ label, hint, multiline = false, value, onChange, onPick, ...inputProps }) {
  const listId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [isUsed, setIsUsed] = useState(false);
  const [active, setActive] = useState(-1);
  const places = usePlaces(isUsed);

  const { start, suggestions } = isOpen ? findSuggestions(places, value) : NOTHING;
  const isListShown = suggestions.length > 0;

  const close = () => {
    setIsOpen(false);
    setActive(-1);
  };

  const pick = (place) => {
    onPick(place, start);
    close();
  };

  const handleKeyDown = (e) => {
    if (!isListShown) return;

    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((active + step + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      pick(suggestions[active]);
    } else if (e.key === "Escape") {
      close();
    }
  };

  const Input = multiline ? "textarea" : "input";

  return (
    <div className="field suggest">
      <label htmlFor={`${listId}-input`}>{label}</label>
      <Input
        {...inputProps}
        id={`${listId}-input`}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
          setActive(-1);
        }}
        onFocus={() => setIsUsed(true)}
        onBlur={close}
        onKeyDown={handleKeyDown}
        autoComplete="off"
        role="combobox"
        aria-expanded={isListShown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
      />
      {hint && <small>{hint}</small>}

      <ul id={listId} role="listbox" aria-label="Places" hidden={!isListShown}>
        {suggestions.map((place, index) => (
          <li
            key={place}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === active}
            // mousedown would blur the field and close the list before the click.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pick(place)}
          >
            {place}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default SuggestField;
