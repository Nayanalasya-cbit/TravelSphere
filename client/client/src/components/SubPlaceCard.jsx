import { useState } from "react";
import { PLACE_TAGS, costTier } from "../utils/destinations";
import { formatMoney } from "../utils/itinerary";
import { plural } from "../utils/planner";

// days is undefined until the place is added to the trip.
function SubPlaceCard({ place, days, onToggle, onChangeDays }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const isAdded = days !== undefined;
    const tags = PLACE_TAGS.filter(({ key }) => place.tags.includes(key)).map(({ label }) => label);

  return (
    <li className={isAdded ? "place-card added" : "place-card"}>
      <div className="place-photo">
        {place.photo && !photoFailed ? (
          <>
            <img src={place.photo.url} alt="" loading="lazy" onError={() => setPhotoFailed(true)} />
            <a href={place.photo.creditUrl} target="_blank" rel="noreferrer">Photo credit</a>
          </>
        ) : (
          <div className="sign" aria-hidden="true">
            <div className="sign-inner">{place.name}</div>
          </div>
        )}
      </div>

      <div className="place-text">
        <h3>{place.name}</h3>
        <p>{place.vibe}</p>
        <p className="muted">See {place.highlights.join(", ")}</p>
        <dl>
          <div>
            <dt>Stay</dt>
            <dd>{plural(place.recommendedDays, "day")}</dd>
          </div>
          <div>
            <dt>{costTier(place.avgDailyCost)}</dt>
            <dd>{formatMoney(place.avgDailyCost, "INR")} a day</dd>
          </div>
          <div>
            <dt>Best time</dt>
            <dd>{place.bestSeason}</dd>
          </div>
        </dl>
        {tags.length > 0 && <p className="hint">Good for: {tags.join(", ").toLowerCase()}</p>}
      </div>

      <div className="place-actions">
        {isAdded && (
          <div className="day-stepper" role="group" aria-label={`Days in ${place.name}`}>
            <button
              type="button"
              className="icon-button"
              aria-label="One day less"
              onClick={() => onChangeDays(-1)}
              disabled={days === 1}
            >
              −
            </button>
            <span aria-live="polite">{plural(days, "day")}</span>
            <button
              type="button"
              className="icon-button"
              aria-label="One day more"
              onClick={() => onChangeDays(1)}
            >
              +
            </button>
          </div>
        )}
        <button
          type="button"
          className={isAdded ? "text-button danger" : "button secondary"}
          aria-label={isAdded ? `Remove ${place.name}` : `Add ${place.name} to trip`}
          onClick={onToggle}
        >
          {isAdded ? "Remove" : "+ Add to trip"}
        </button>
      </div>
    </li>
  );
}

export default SubPlaceCard;
