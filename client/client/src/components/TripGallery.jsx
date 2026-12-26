import PhotoUploader, { MAX_PHOTOS } from "./PhotoUploader";
import "./TripGallery.css";

function TripGallery({ tripId, photos, onOpen, onUploaded }) {
  return (
    <section id="scrapbook" className="gallery" aria-labelledby="gallery-title">
      <h2 id="gallery-title">Scrapbook</h2>

      {photos.length > 0 && (
        <ul className="scrapbook">
          {photos.map((photo, index) => {
            const text = photo.caption || photo.place;
            return (
              <li key={photo._id}>
                <button
                  type="button"
                  aria-label={`Open photo ${index + 1}${text && `: ${text}`}`}
                  onClick={() => onOpen(photo._id)}
                >
                  <img src={photo.url} alt="" loading="lazy" />
                  {text && <span>{text}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {photos.length < MAX_PHOTOS ? (
        <PhotoUploader tripId={tripId} photoCount={photos.length} onUploaded={onUploaded} />
      ) : (
        <p className="muted">This scrapbook is full, with {MAX_PHOTOS} photos.</p>
      )}
    </section>
  );
}

export default TripGallery;
