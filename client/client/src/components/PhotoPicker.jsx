import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/client";

// Shows free photos of a place. Nothing is copied until the trip is saved.
function PhotoPicker({ place, selectedTitle, onSelect }) {
  const [search, setSearch] = useState(place);
  const [query, setQuery] = useState(place);
  const [result, setResult] = useState({}); // { query, photos } or { query, error }

  useEffect(() => {
    let ignore = false;

    api
      .post("/api/photos/search", { destination: query })
      .then((res) => {
        if (!ignore) setResult({ query, photos: res.data.photos });
      })
      .catch((err) => {
        if (!ignore) setResult({ query, error: getErrorMessage(err, "Could not load photos.") });
      });

    return () => {
      ignore = true;
    };
  }, [query]);

  const { photos, error } = result.query === query ? result : {};
  const submitSearch = () => {
    if (search.trim()) setQuery(search.trim());
  };

  return (
    <div className="photo-picker">
      <div className="photo-search">
        <label className="field">
          Search free photos
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault(); // Enter would save the trip
              submitSearch();
            }}
            maxLength={120}
          />
        </label>
        <button type="button" className="button secondary" onClick={submitSearch}>Search</button>
      </div>

      {!photos && !error && <p className="hint" role="status">Looking for photos of {query}...</p>}
      {error && <p className="message error" role="alert">{error}</p>}
      {photos?.length === 0 && (
        <p className="hint">No photos of {query}. Try a landmark, such as Eiffel Tower.</p>
      )}

      {photos?.length > 0 && (
        <>
          <div className="photo-grid">
            {photos.map((photo) => (
              <button
                key={photo.title}
                type="button"
                className="photo-option"
                aria-pressed={photo.title === selectedTitle}
                onClick={() => onSelect(photo.title === selectedTitle ? null : photo)}
              >
                <img
                  src={photo.thumbUrl}
                  alt={photo.title.replace(/^File:|\.\w+$/g, "")}
                  loading="lazy"
                />
              </button>
            ))}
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
