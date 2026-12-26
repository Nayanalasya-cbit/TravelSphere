import { useState } from "react";
import "../pages/Destination.css";

const DIETS = [
  { key: "veg", label: "Vegetarian" },
  { key: "vegan", label: "Vegan" },
  { key: "non-veg", label: "Non-veg" },
  { key: "halal", label: "Halal" },
];

const WHERE = {
  street: "Street food",
  restaurant: "Restaurant",
  either: "Street or restaurant",
};

export function Dishes({ dishes }) {
  const [diet, setDiet] = useState("");
  const shown = dishes.filter(({ diets }) => !diet || diets.includes(diet));

  return (
    <>
      <div className="chips" role="group" aria-label="Diet">
        <button type="button" className="chip" aria-pressed={!diet} onClick={() => setDiet("")}>
          Everything
        </button>
        {DIETS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            className="chip"
            aria-pressed={diet === key}
            onClick={() => setDiet(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {shown.length === 0 && <p>No dish in this guide is marked for that diet.</p>}
      <ul className="dishes">
        {shown.map((dish) => (
          <li key={dish.name}>
            <h3>{dish.name}</h3>
            <p>{dish.description}</p>
            <p className="muted">
              {WHERE[dish.where]}, {dish.price}
            </p>
          </li>
        ))}
      </ul>
      {diet && (
        <p className="message warning">
          Recipes differ from place to place. Always ask about ingredients, above all if you have
          an allergy.
        </p>
      )}
    </>
  );
}

export function Phrases({ phrases }) {
  return (
    <div className="table-scroll">
      <table className="phrases">
        <thead>
          <tr>
            <th scope="col">English</th>
            <th scope="col">Local</th>
            <th scope="col">Sounds like</th>
          </tr>
        </thead>
        <tbody>
          {phrases.map((phrase) => (
            <tr key={phrase.meaning}>
              <td>{phrase.meaning}</td>
              <td>{phrase.local}</td>
              <td>{phrase.pronunciation}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
