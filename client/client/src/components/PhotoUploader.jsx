import { useEffect, useRef, useState } from "react";
import api, { getErrorMessage } from "../api/client";
import { plural } from "../utils/planner";
import { shrinkImage } from "../utils/shrinkImage";

export const MAX_PHOTOS = 40; // keep in step with server/controllers/tripPhotoController.js
const UPLOADS_AT_ONCE = 3;

let nextId = 0;

// Uploads many photos to one trip. Each photo is its own request with its own progress,
// so a failed one can be tried again without repeating the others.
// place: the stop these photos show, or "" for the whole trip.
function PhotoUploader({ tripId, place = "", photoCount, onUploaded }) {
  // { id, file, previewUrl, status: "waiting" | "uploading" | "failed", progress, error }
  const [items, setItems] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [notice, setNotice] = useState("");

  const queue = useRef([]);
  const running = useRef(0);
  const urls = useRef(new Set());
  const stopper = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    const previews = urls.current;
    stopper.current = controller;

    return () => {
      controller.abort(); // leaving the page stops what is still uploading
      previews.forEach((url) => URL.revokeObjectURL(url));
      previews.clear();
    };
  }, []);

  const updateItem = (id, changes) =>
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, ...changes } : item))
    );

  const removeItem = ({ id, previewUrl }) => {
    queue.current = queue.current.filter((item) => item.id !== id);
    URL.revokeObjectURL(previewUrl);
    urls.current.delete(previewUrl);
    setItems((current) => current.filter((item) => item.id !== id));
  };

  const uploadOne = async (item) => {
    updateItem(item.id, { status: "uploading", progress: 0, error: "" });

    try {
      const formData = new FormData();
      formData.append("place", place);
      formData.append("image", await shrinkImage(item.file), "photo.jpg");

      const res = await api.post(`/api/trips/${tripId}/photos`, formData, {
        signal: stopper.current.signal,
        onUploadProgress: ({ progress = 0 }) => updateItem(item.id, { progress }),
      });

      removeItem(item);
      onUploaded(res.data.photo);
    } catch (err) {
      if (stopper.current.signal.aborted) return;
      updateItem(item.id, { status: "failed", error: getErrorMessage(err, "Upload failed.") });
    }
  };

  // Starts waiting uploads until enough are running. Each finished one starts the next.
  const startUploads = () => {
    while (running.current < UPLOADS_AT_ONCE && queue.current.length > 0) {
      const item = queue.current.shift();
      running.current += 1;
      uploadOne(item).finally(() => {
        running.current -= 1;
        startUploads();
      });
    }
  };

  const addFiles = (fileList) => {
    const images = [...fileList].filter((file) => file.type.startsWith("image/"));
    const space = Math.max(0, MAX_PHOTOS - photoCount - items.length);
    const accepted = images.slice(0, space);
    const notImages = fileList.length - images.length;
    const noSpace = images.length - accepted.length;

    setNotice(
      [
        notImages > 0 && `${plural(notImages, "file")} skipped, because only images work.`,
        noSpace > 0 &&
          `${plural(noSpace, "photo")} skipped, because a trip can have up to ${MAX_PHOTOS}.`,
      ]
        .filter(Boolean)
        .join(" ")
    );

    const added = accepted.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      urls.current.add(previewUrl);
      nextId += 1;
      return { id: nextId, file, previewUrl, status: "waiting", progress: 0, error: "" };
    });

    setItems((current) => [...current, ...added]);
    queue.current.push(...added);
    startUploads();
  };

  const retry = (failed) => {
    failed.forEach(({ id }) => updateItem(id, { status: "waiting", error: "" }));
    queue.current.push(...failed);
    startUploads();
  };

  const failed = items.filter(({ status }) => status === "failed");

  return (
    <div className="uploader">
      <label
        className={isDragging ? "drop-zone dragging" : "drop-zone"}
        onDragOver={(e) => {
          e.preventDefault(); // without this, the browser opens the dropped file
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        <input
          type="file"
          accept="image/*"
          multiple
          className="visually-hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = ""; // so the same photo can be chosen again
          }}
        />
        <strong>Add photos</strong>
        <span>Drop them here, or click to choose several at once</span>
      </label>

      {notice && <p className="message warning" role="status">{notice}</p>}

      {items.length > 0 && (
        <ul className="uploads" aria-label="Uploads">
          {items.map((item) => (
            <li key={item.id}>
              <img src={item.previewUrl} alt="" />
              <div>
                <p className="upload-name">{item.file.name}</p>
                {item.status === "failed" ? (
                  <p className="upload-error">{item.error}</p>
                ) : (
                  <progress value={item.progress} aria-label={`Uploading ${item.file.name}`} />
                )}
              </div>
              {item.status !== "uploading" && (
                <button
                  type="button"
                  className="text-button"
                  aria-label={`Remove ${item.file.name}`}
                  onClick={() => removeItem(item)}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {failed.length > 0 && (
        <button type="button" className="button secondary" onClick={() => retry(failed)}>
          Try {plural(failed.length, "photo")} again
        </button>
      )}
    </div>
  );
}

export default PhotoUploader;
