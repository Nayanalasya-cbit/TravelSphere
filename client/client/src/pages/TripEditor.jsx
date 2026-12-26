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
      <main className="page form-page">
        <header className="form-header">
          <h1>Plan a trip</h1>
          <Link to="/trips">All trips</Link>
        </header>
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
      <main className="page form-page">
        <header className="form-header">
          <h1>Edit trip</h1>
          <Link to={`/trips/${id}`}>Back without saving</Link>
        </header>
        {!trip && !error && <p>Loading this trip...</p>}
        {error && <div className="message error" role="alert">{error}</div>}
        {trip && <TripForm key={id} trip={trip} />}
      </main>
    </>
  );
}
