import { Link } from "react-router-dom";
import { formatMoney } from "../utils/itinerary";

function TripCard({ trip }) {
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
        {!trip.itinerary && <p className="muted">No itinerary yet</p>}
      </div>
    </Link>
  );
}

export default TripCard;
