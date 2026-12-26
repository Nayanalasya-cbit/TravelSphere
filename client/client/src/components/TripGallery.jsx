import { useState } from "react";
import PhotoUploader, { MAX_PHOTOS } from "./PhotoUploader";
import PhotoViewer from "./PhotoViewer";
import "./TripGallery.css";

function TripGallery({ tripId, initialPhotos }) {
  const [photos, setPhotos] = useState(initialPhotos);
  const [openId, setOpenId] = useState(null);
  const openIndex = photos.findIndex((photo) => photo._id === openId);

  const step = (change) =>
    setOpenId(photos[(openIndex + change + photos.length) % photos.length]._id);

  return (
    <section id="scrapbook" className="gallery" aria-labelledby="gallery-title">
      <h2 id="gallery-title">Scrapbook</h2>

      {photos.length > 0 && (
        <ul className="scrapbook">
          {photos.map((photo, index) => (
            <li key={photo._id}>
              <button
                type="button"
                aria-label={`Open photo ${index + 1}${photo.caption && `: ${photo.caption}`}`}
                onClick={() => setOpenId(photo._id)}
              >
                <img src={photo.url} alt="" loading="lazy" />
                {photo.caption && <span>{photo.caption}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}

      {photos.length < MAX_PHOTOS ? (
        <PhotoUploader
          tripId={tripId}
          photoCount={photos.length}
          onUploaded={(photo) => setPhotos((current) => [...current, photo])}
        />
      ) : (
        <p className="muted">This scrapbook is full, with {MAX_PHOTOS} photos.</p>
      )}

      {openIndex >= 0 && (
        <PhotoViewer
          key={openId}
          tripId={tripId}
          photo={photos[openIndex]}
          position={openIndex + 1}
          total={photos.length}
          onStep={step}
          onSaved={(saved) =>
            setPhotos((current) => current.map((photo) => (photo._id === saved._id ? saved : photo)))
          }
          onDeleted={(id) => {
            setPhotos((current) => current.filter((photo) => photo._id !== id));
            setOpenId(null);
          }}
          onClose={() => setOpenId(null)}
        />
      )}
    </section>
  );
}

export default TripGallery;
