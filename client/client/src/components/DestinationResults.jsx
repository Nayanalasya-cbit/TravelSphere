import { Link } from "react-router-dom";
import { destinationPath } from "../utils/destinations";
import { formatMoney } from "../utils/itinerary";
import { plural } from "../utils/planner";

const STATUS_TEXT = {
  luxury: "Plenty of room in your budget",
  comfortable: "Comfortable on your budget",
  tight: "Possible with basic choices",
};

// The places from /api/planner/discover. onCheck opens the full estimate for one of them.
function DestinationResults({ results, currency, onCheck }) {
  const { affordable, outOfReach } = results;
  const money = (amount) => formatMoney(Math.round(amount), currency);

  return (
    <div className="estimate">
      <section>
        <h2>
          {affordable.length > 0
            ? `${plural(affordable.length, "place")} you can afford`
            : "Nothing fits this budget yet"}
        </h2>
        {affordable.length === 0 && (
          <p>Try fewer days, a bigger budget, or a different month. These came closest:</p>
        )}

        {affordable.length > 0 && (
          <ul className="destinations">
            {affordable.map((place) => (
              <li key={place.name}>
                <div>
                  <h3>
                    <Link to={destinationPath(place.name)}>{place.name}</Link>
                  </h3>
                  <p>{place.reason}</p>
                  <p className={place.status === "tight" ? "muted" : "fits"}>
                    {STATUS_TEXT[place.status]}, up to {plural(place.maxDays, "day")}
                  </p>
                </div>
                <div className="destination-side">
                  <p>
                    {money(place.cheapestTotal)} to {money(place.comfortableTotal)}
                  </p>
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => onCheck(place.name)}
                  >
                    See costs
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {outOfReach.length > 0 && (
        <section>
          {affordable.length > 0 && <h2>Just out of reach</h2>}
          <ul className="out-of-reach">
            {outOfReach.map((place) => (
              <li key={place.name}>
                <strong>{place.name}</strong>, from about {money(place.cheapestTotal)}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="hint">AI estimates of typical prices, not live fares.</p>
    </div>
  );
}

export default DestinationResults;
