import { Link, useLocation, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import TripForm from "../components/TripForm";
import { useTrip } from "../hooks/useTrip";
import "./Trips.css";

export function NewTrip() {
  const start = useLocation().state; // filled in when coming from the budget page

  return (
    <>
      <title>Plan a trip | TravelSphere</title>
      <Navbar />
      <main className="page">
        <Link to="/trips" className="back-link">All trips</Link>
        <h1>Plan a trip</h1>
        <TripForm start={start} />
      </main>
    </>
  );
}

export function EditTrip() {
  const { id } = useParams();
  const { trip, error } = useTrip(id);

  return (
    <>
      <title>Edit trip | TravelSphere</title>
      <Navbar />
      <main className="page">
        <Link to={`/trips/${id}`} className="back-link">Back without saving</Link>
        <h1>Edit trip</h1>
        {!trip && !error && <p>Loading this trip...</p>}
        {error && <div className="message error" role="alert">{error}</div>}
        {trip && <TripForm key={id} trip={trip} />}
      </main>
    </>
  );
}
