import { Link } from "react-router-dom";
import { listNames } from "../utils/budgetTrim";
import { formatMoney } from "../utils/itinerary";

function TripCard({ trip }) {
  const stops = trip.itinerary?.days.flatMap((day) => day.stops) ?? [];
  const names = [...new Set(stops.map(({ name }) => name))];
  const visited = stops.filter((stop) => stop.visited).length;

  const facts = [
    trip.days && `${trip.days} ${trip.days === 1 ? "day" : "days"}`,
    trip.budget != null && formatMoney(trip.budget, trip.currency),
  ].filter(Boolean);

  return (
    <Link to={`/trips/${trip._id}`} className="trip-card">
      {trip.image ? (
        <img src={trip.image} alt="" className="trip-photo" loading="lazy" />
      ) : (
        <div className="sign trip-photo" aria-hidden="true">
          <div className="sign-inner">{trip.destination}</div>
        </div>
      )}

      <div className="trip-card-text">
        <h2>{trip.title}</h2>
        <p>{trip.destination}</p>
        <p className="muted">{facts.join(", ") || "No budget set"}</p>
        {names.length > 0 && (
          <p className="trip-stops">
            {listNames(names)}
            {visited > 0 && ` (${visited} of ${stops.length} visited)`}
          </p>
        )}
        {!trip.itinerary && <p className="muted">No itinerary yet</p>}
      </div>
    </Link>
  );
}

export default TripCard;
