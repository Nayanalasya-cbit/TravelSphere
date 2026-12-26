import { useEffect, useRef, useState } from "react";
import PhotoPicker from "./PhotoPicker";
import { IMAGE_TYPES } from "../api/uploadImage";
import { NO_PHOTOS, findCover } from "../utils/tripPhotos";

let nextId = 0;

// Chooses the trip's cover: a free photo, or one of the user's own. Other uploads go to
// the scrapbook. Nothing is sent until the trip is saved.
// searchPlace: what to search right away. city: offered as a button instead.
function PhotoChooser({ photos, onChange, currentImage, searchPlace, city, onSearch }) {
  const [tab, setTab] = useState("find");
  const urls = useRef(new Set());
  const { found, uploads } = photos;
  const cover = findCover(photos);
  const shownCover = found?.thumbUrl ?? cover?.previewUrl ?? currentImage;

  useEffect(() => {
    const previews = urls.current;
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
      previews.clear();
    };
  }, []);

  const addFiles = (e) => {
    const added = [...e.target.files].map((file) => {
      const previewUrl = URL.createObjectURL(file);
      urls.current.add(previewUrl);
      nextId += 1;
      return { id: nextId, file, previewUrl };
    });
    e.target.value = ""; // so the same photo can be chosen again
    if (added.length === 0) return;

    onChange({
      found: null,
      uploads: [...uploads, ...added],
      coverId: found || !cover ? added[0].id : cover.id,
    });
  };

  const removeUpload = ({ id, previewUrl }) => {
    URL.revokeObjectURL(previewUrl);
    urls.current.delete(previewUrl);
    const left = uploads.filter((upload) => upload.id !== id);
    onChange({
      ...photos,
      uploads: left,
      coverId: photos.coverId === id ? left[0]?.id : photos.coverId,
    });
  };

  return (
    <fieldset className="photo-chooser">
      <legend>Photos (optional)</legend>

      <div className="photo-tabs">
        {shownCover && <img src={shownCover} alt="Cover of this trip" />}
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
            My photos{uploads.length > 0 && ` (${uploads.length})`}
          </button>
          {(found || uploads.length > 0) && (
            <button type="button" className="text-button" onClick={() => onChange(NO_PHOTOS)}>
              Clear
            </button>
          )}
        </div>
      </div>

      {tab === "find" && searchPlace && (
        <PhotoPicker
          key={searchPlace}
          place={searchPlace}
          selectedTitle={found?.title}
          onSelect={(photo) => onChange({ ...photos, found: photo })}
        />
      )}
      {tab === "find" && !searchPlace && city && (
        <button type="button" className="button secondary" onClick={onSearch}>
          See photos of {city}
        </button>
      )}
      {tab === "find" && !searchPlace && !city && (
        <p className="hint">Enter a destination to see free photos of it.</p>
      )}

      {tab === "upload" && (
        <>
          {uploads.length > 0 && (
            <ul className="photo-grid">
              {uploads.map((upload) => (
                <li key={upload.id}>
                  <button
                    type="button"
                    className="photo-option"
                    aria-label={`Use ${upload.file.name} as cover`}
                    aria-pressed={upload === cover}
                    onClick={() => onChange({ ...photos, found: null, coverId: upload.id })}
                  >
                    <img src={upload.previewUrl} alt="" />
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    aria-label={`Remove ${upload.file.name}`}
                    onClick={() => removeUpload(upload)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div>
            <label className="button secondary">
              {uploads.length > 0 ? "Add more photos" : "Choose photos"}
              <input
                type="file"
                accept={IMAGE_TYPES}
                multiple
                className="visually-hidden"
                onChange={addFiles}
              />
            </label>
          </div>
          <p className="hint">
            {uploads.length > 1
              ? "Click a photo to make it the cover. The others go to the scrapbook."
              : "Choose several at once. One is the cover, the others go to the scrapbook."}
          </p>
        </>
      )}
    </fieldset>
  );
}

export default PhotoChooser;
