import { useState } from "react";
import LoadState from "./LoadState";
import { useSharedData } from "../hooks/useSharedData";

// Shows free photos of a place, to choose several from. Nothing is copied until the trip
// is saved. Give it a key per query, so the search box starts fresh.
function PhotoPicker({ query, selectedTitles, onSearch, onToggle }) {
  const [text, setText] = useState(query);
  const state = useSharedData(query && "/api/photos/search", { destination: query });
  const photos = state.data?.photos;

  const submit = () => {
    if (text.trim()) onSearch(text.trim());
  };

  return (
    <div className="photo-picker">
      <div className="photo-search">
        <label className="field">
          Search free photos
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault(); // Enter would save the trip
              submit();
            }}
            maxLength={120}
          />
        </label>
        <button type="button" className="button secondary" onClick={submit}>Search</button>
      </div>

      <LoadState state={state} loadingText={`Looking for photos of ${query}...`} />
      {photos?.length === 0 && (
        <p className="hint">No photos of {query}. Try a landmark, such as Eiffel Tower.</p>
      )}

      {photos?.length > 0 && (
        <>
          <div className="photo-grid">
            {photos.map((photo) => {
              const isSelected = selectedTitles.includes(photo.title);
              return (
                <button
                  key={photo.title}
                  type="button"
                  className="photo-option"
                  aria-pressed={isSelected}
                  onClick={() => onToggle(photo)}
                >
                  <img
                    src={photo.thumbUrl}
                    alt={photo.title.replace(/^File:|\.\w+$/g, "")}
                    loading="lazy"
                  />
                  {isSelected && <span className="check" aria-hidden="true">✓</span>}
                </button>
              );
            })}
          </div>
          <p className="hint">
            Free photos from Wikimedia Commons. The photographer is named on your trip page.
          </p>
        </>
      )}
    </div>
  );
}

export default PhotoPicker;
