import { useEffect, useRef, useState } from "react";
import PhotoPicker from "./PhotoPicker";
import { IMAGE_TYPES } from "../api/uploadImage";
import { NO_PHOTOS, addPhotos, removePhoto } from "../utils/tripPhotos";

let nextId = 0;

// Chooses any number of free photos and the user's own. One is the cover, the others go
// to the scrapbook. Nothing is sent until the trip is saved.
// search: { query, place }, where place is the stop the photos will belong to, or "".
function PhotoChooser({ photos, onChange, currentImage, search, onSearch, city, stopNames }) {
  const [tab, setTab] = useState("find");
  const urls = useRef(new Set());
  const { items, coverId } = photos;
  const hasCover = Boolean(currentImage);

  useEffect(() => {
    const previews = urls.current;
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
      previews.clear();
    };
  }, []);

  const addFiles = (e) => {
    const added = [...e.target.files].map((file) => {
      const thumbUrl = URL.createObjectURL(file);
      urls.current.add(thumbUrl);
      nextId += 1;
      return { id: `upload-${nextId}`, name: file.name, file, thumbUrl, place: "" };
    });
    e.target.value = ""; // so the same photo can be chosen again
    onChange(addPhotos(photos, added, hasCover));
  };

  const remove = ({ id, file, thumbUrl }) => {
    if (file) {
      URL.revokeObjectURL(thumbUrl);
      urls.current.delete(thumbUrl);
    }
    onChange(removePhoto(photos, id, hasCover));
  };

  const togglePhoto = ({ title, thumbUrl }) => {
    const chosen = items.find((item) => item.id === title);
    if (chosen) {
      remove(chosen);
      return;
    }
    const name = title.replace(/^File:|\.\w+$/g, "");
    onChange(
      addPhotos(photos, [{ id: title, title, name, thumbUrl, place: search.place }], hasCover)
    );
  };

  const places = [
    ...(city ? [{ label: city, query: city, place: "" }] : []),
    // The city helps Commons find the right "Fort" or "Old Market".
    ...stopNames.map((name) => ({ label: name, query: `${name}, ${city}`, place: name })),
  ];

  return (
    <fieldset className="photo-chooser">
      <legend>Photos (optional)</legend>

      <div className="chips">
        <button
          type="button"
          className="chip"
          aria-pressed={tab === "find"}
          onClick={() => setTab("find")}
        >
          Free photos
        </button>
        <button
          type="button"
          className="chip"
          aria-pressed={tab === "upload"}
          onClick={() => setTab("upload")}
        >
          My photos
        </button>
      </div>

      {items.length > 0 && (
        <div className="chosen-photos">
          <p>
            <strong aria-live="polite">{items.length} selected</strong>{" "}
            <button type="button" className="text-button" onClick={() => onChange(NO_PHOTOS)}>
              Clear all
            </button>
          </p>
          <ul>
            {items.map((item) => (
              <li key={item.id}>
                <img src={item.thumbUrl} alt={item.name} />
                <button
                  type="button"
                  className="star"
                  aria-label={`Use ${item.name} as cover`}
                  aria-pressed={item.id === coverId}
                  title="Use as cover"
                  onClick={() => onChange({ ...photos, coverId: item.id })}
                >
                  {item.id === coverId ? "★" : "☆"}
                </button>
                <button
                  type="button"
                  className="remove"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => remove(item)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <p className="hint">
            {coverId === null
              ? "Press a star to replace the current cover. All of these go to the scrapbook."
              : "The star marks the cover. The others go to the scrapbook."}
          </p>
        </div>
      )}

      {tab === "find" && (
        <>
          {places.length > 0 && (
            <div className="chips place-chips" role="group" aria-label="Photos of">
              {places.map(({ label, query, place }) => (
                <button
                  key={query}
                  type="button"
                  className="chip"
                  aria-pressed={search?.query === query || (!place && search?.isWholeTrip)}
                  onClick={() => onSearch({ query, place, isWholeTrip: !place })}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {search && (
            <PhotoPicker
              key={search.query}
              query={search.query}
              selectedTitles={items.map(({ title }) => title)}
              onSearch={(query) => onSearch({ query, place: "" })}
              onToggle={togglePhoto}
            />
          )}
          {!search && (
            <p className="hint">
              {places.length > 0
                ? "Choose a place to see free photos of it."
                : "Enter a destination to see free photos of it."}
            </p>
          )}
        </>
      )}

      {tab === "upload" && (
        <div>
          <label className="button secondary">
            Choose photos
            <input
              type="file"
              accept={IMAGE_TYPES}
              multiple
              className="visually-hidden"
              onChange={addFiles}
            />
          </label>
          <p className="hint">Choose several at once. JPEG, PNG or WebP.</p>
        </div>
      )}
    </fieldset>
  );
}

export default PhotoChooser;
