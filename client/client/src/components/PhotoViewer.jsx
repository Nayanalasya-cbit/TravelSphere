import { useEffect, useRef, useState } from "react";
import PhotoCredit from "./PhotoCredit";
import api, { getErrorMessage } from "../api/client";

// One photo, large, with its caption. Give it a key per photo, so its state starts fresh.
function PhotoViewer({ tripId, photo, position, total, onStep, onSaved, onDeleted, onClose }) {
  const dialogRef = useRef(null);
  const [caption, setCaption] = useState(photo.caption);
  const [isConfirming, setIsConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const url = `/api/trips/${tripId}/photos/${photo._id}`;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const run = async (request, onDone, fallback) => {
    setError("");
    setBusy(true);
    try {
      onDone(await request());
    } catch (err) {
      setError(getErrorMessage(err, fallback));
      setBusy(false);
    }
  };

  const saveCaption = (e) => {
    e.preventDefault();
    run(
      () => api.patch(url, { caption }),
      (res) => {
        onSaved(res.data.photo);
        setCaption(res.data.photo.caption);
        setBusy(false);
      },
      "Could not save the caption."
    );
  };

  const deletePhoto = () =>
    run(() => api.delete(url), () => onDeleted(photo._id), "Could not delete the photo.");

  return (
    <dialog
      ref={dialogRef}
      className="dialog photo-viewer"
      aria-label={photo.caption || `Photo ${position} of ${total}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.target.tagName === "INPUT") return; // arrows move the text cursor there
        if (e.key === "ArrowLeft") onStep(-1);
        if (e.key === "ArrowRight") onStep(1);
      }}
    >
      <img src={photo.url} alt={photo.caption} />

      {(photo.place || photo.credit) && (
        <p className="hint">
          {photo.place && `${photo.place}. `}
          {photo.credit && <PhotoCredit credit={photo.credit} />}
        </p>
      )}

      <div className="viewer-bar">
        <button type="button" className="button secondary" onClick={() => onStep(-1)} disabled={total < 2}>
          Previous
        </button>
        <span>{position} of {total}</span>
        <button type="button" className="button secondary" onClick={() => onStep(1)} disabled={total < 2}>
          Next
        </button>
      </div>

      {error && <p className="message error" role="alert">{error}</p>}

      <form className="caption-form" onSubmit={saveCaption}>
        <label className="field">
          Caption
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={200}
          />
        </label>
        <button type="submit" className="button" disabled={busy || caption.trim() === photo.caption}>
          Save caption
        </button>
      </form>

      <div className="viewer-bar">
        {isConfirming ? (
          <span className="button-row">
            <button type="button" className="button danger" onClick={deletePhoto} disabled={busy}>
              Delete for good
            </button>
            <button type="button" className="button secondary" onClick={() => setIsConfirming(false)}>
              Keep it
            </button>
          </span>
        ) : (
          <button type="button" className="text-button danger" onClick={() => setIsConfirming(true)}>
            Delete photo
          </button>
        )}
        <button type="button" className="button" onClick={onClose}>Close</button>
      </div>
    </dialog>
  );
}

export default PhotoViewer;
