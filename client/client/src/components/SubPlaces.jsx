import { useState } from "react";
import PhotoUploader from "./PhotoUploader";
import { formatDuration, formatMoney } from "../utils/itinerary";
import { buildGoogleMapsUrl } from "../utils/maps";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "todo", label: "Not visited" },
  { key: "visited", label: "Visited" },
];

// Every stop of the trip with its own photos and a visited switch.
// Photos belong to a place name, so several days at one place share them.
function SubPlaces({
  trip,
  itinerary,
  photos,
  savingStop,
  onToggleVisited,
  onOpenPhoto,
  onUploaded,
}) {
  const [filter, setFilter] = useState("all");
  const [uploadingTo, setUploadingTo] = useState(null); // key of the stop with an open uploader

  const stops = itinerary.days.flatMap((day, dayIndex) =>
    day.stops.map((stop, stopIndex) => ({ stop, dayIndex, stopIndex, key: `${dayIndex}-${stopIndex}` }))
  );
  const visitedCount = stops.filter(({ stop }) => stop.visited).length;
  const shown = stops.filter(
    ({ stop }) => filter === "all" || Boolean(stop.visited) === (filter === "visited")
  );

  return (
    <div className="sub-places">
      <div>
        <p aria-live="polite">
          <strong>{visitedCount} of {stops.length}</strong> visited
        </p>
        <progress value={visitedCount} max={stops.length || 1} aria-label="Places visited" />
      </div>

      <div className="chips" role="group" aria-label="Show">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            className="chip"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="muted">Nothing here yet.</p>}

      <ul>
        {shown.map(({ stop, dayIndex, stopIndex, key }) => {
          const own = photos.filter(({ place }) => place === stop.name);

          return (
            <li key={key} className={stop.visited ? "visited" : undefined}>
              <div className="sub-place-top">
                <div>
                  <h3>{stop.name}</h3>
                  <p className="muted">
                    Day {dayIndex + 1}, {formatDuration(stop.durationMinutes)},{" "}
                    {stop.estimatedCost ? formatMoney(stop.estimatedCost, trip.currency) : "free"}
                  </p>
                </div>
                <label className="visited-toggle">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label={`Visited ${stop.name}`}
                    checked={Boolean(stop.visited)}
                    disabled={savingStop === key}
                    onChange={() => onToggleVisited(dayIndex, stopIndex)}
                  />
                  {stop.visited ? "Visited" : "Not visited"}
                </label>
              </div>

              {stop.notes && <p>{stop.notes}</p>}

              {own.length > 0 && (
                <div className="sub-place-photos">
                  {own.map((photo, index) => (
                    <button
                      key={photo._id}
                      type="button"
                      aria-label={`Open photo ${index + 1} of ${stop.name}`}
                      onClick={() => onOpenPhoto(photo._id)}
                    >
                      <img src={photo.url} alt="" loading="lazy" />
                    </button>
                  ))}
                </div>
              )}

              <div className="button-row">
                <button
                  type="button"
                  className="text-button"
                  aria-label={`Add photos of ${stop.name}`}
                  aria-expanded={uploadingTo === key}
                  onClick={() => setUploadingTo(uploadingTo === key ? null : key)}
                >
                  {uploadingTo === key ? "Close upload" : "Add photos"}
                </button>
                <a
                  href={buildGoogleMapsUrl([stop], trip.destination)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-button"
                  aria-label={`View ${stop.name} on map`}
                >
                  View on map
                </a>
              </div>

              {uploadingTo === key && (
                <PhotoUploader
                  tripId={trip._id}
                  place={stop.name}
                  photoCount={photos.length}
                  onUploaded={onUploaded}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default SubPlaces;
