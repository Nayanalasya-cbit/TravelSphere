import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import TripCard from "../components/TripCard";
import api, { getErrorMessage } from "../api/client";
import "./Trips.css";

function MyTrips() {
  const [trips, setTrips] = useState(null); // null while loading
  const [error, setError] = useState("");
  const notice = useLocation().state?.notice;

  useEffect(() => {
    let ignore = false;

    api
      .get("/api/trips/my-trips")
      .then((res) => {
        if (!ignore) setTrips(res.data.toReversed()); // newest first
      })
      .catch((err) => {
        if (!ignore) setError(getErrorMessage(err, "Could not load your trips."));
      });

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <>
      <title>My trips | TravelSphere</title>
      <Navbar />

      <main className="page">
        <div className="page-header">
          <h1>My trips</h1>
          {trips?.length > 0 && <Link to="/trips/new" className="button">Plan a trip</Link>}
        </div>

        {notice && <div className="message page-message" role="status">{notice}</div>}

        {!trips && !error && <p>Loading your trips...</p>}

        {error && (
          <div className="message error" role="alert">
            <p>{error}</p>
            <button className="button" onClick={() => window.location.reload()}>Try again</button>
          </div>
        )}

        {trips?.length === 0 && (
          <div className="sign empty-state">
            <div className="sign-inner">
              <h2>Where to first?</h2>
              <p>Give a place, a number of days and a budget. You get a day-by-day route.</p>
              <div className="button-row">
                <Link to="/trips/new" className="button accent">Plan a trip</Link>
                <Link to="/explore" className="button secondary">See where my budget goes</Link>
              </div>
            </div>
          </div>
        )}

        {trips?.length > 0 && (
          <div className="trip-grid">
            {trips.map((trip) => (
              <TripCard key={trip._id} trip={trip} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}

export default MyTrips;
