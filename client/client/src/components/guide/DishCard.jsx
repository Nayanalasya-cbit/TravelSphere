import { useState } from "react";
import { ALLERGENS } from "../../utils/allergyCards";
import { WHERE, formatPrice } from "../../utils/guide";

const labelOf = (name) => ALLERGENS.find(({ key }) => key === name)?.label ?? name;

// convert: { currency, rate } or null. Without onToggleSave there is no save button.
function DishCard({ dish, currency, convert, isSaved, onToggleSave }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const { photo, allergens } = dish;

  return (
    <li className="dish-card">
      <div className="place-photo">
        {photo && !photoFailed ? (
          <>
            <img src={photo.url} alt="" loading="lazy" onError={() => setPhotoFailed(true)} />
            <a href={photo.creditUrl} target="_blank" rel="noreferrer">
              {photo.author}, {photo.license}
            </a>
          </>
        ) : (
          <div className="sign" aria-hidden="true">
            <div className="sign-inner">{dish.name}</div>
          </div>
        )}
      </div>

      <div className="dish-text">
        <h3>{dish.name}</h3>
        <p>{dish.description}</p>
        <p>
          <strong>{formatPrice(dish, currency)}</strong>
          {convert && (
            <span className="muted">
              , about {formatPrice(dish, convert.currency, convert.rate)}
            </span>
          )}
        </p>
        <p className="muted">{WHERE[dish.where]}</p>
        <ul className="allergens" aria-label="Allergens">
          {allergens.map(({ name, likelihood }) => (
            <li key={name} className={likelihood}>
              {likelihood === "usually" ? "Contains" : "May contain"} {labelOf(name).toLowerCase()}
            </li>
          ))}
          {allergens.length === 0 && <li className="unknown">No allergens listed, so ask</li>}
        </ul>
      </div>

      {onToggleSave && (
        <button
          type="button"
          className={isSaved ? "button" : "button secondary"}
          aria-pressed={isSaved}
          aria-label={`Save ${dish.name}`}
          onClick={onToggleSave}
        >
          {isSaved ? "Saved" : "Save dish"}
        </button>
      )}
    </li>
  );
}

export default DishCard;
