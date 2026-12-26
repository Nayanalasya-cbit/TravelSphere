import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import FeatureGrid from "../components/FeatureGrid";
import Navbar from "../components/Navbar";
import PopularPlaces from "../components/PopularPlaces";
import SuggestField from "../components/SuggestField";
import TripCard from "../components/TripCard";
import api from "../api/client";
import { destinationPath, slugify } from "../utils/destinations";
import "./Trips.css";
import "./Dashboard.css";

const RECENT_COUNT = 3;

function Dashboard() {
  const [search, setSearch] = useState("");
  const [trips, setTrips] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    let ignore = false;

    // Recent trips are an extra here. If they fail to load, the rest still works,
    // and the My trips page shows the error.
    api
      .get("/api/trips/my-trips")
      .then((res) => {
        if (!ignore) setTrips(res.data.toReversed());
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, []);

  const explore = (place) => {
    if (slugify(place)) navigate(destinationPath(place));
  };

  return (
    <>
      <title>TravelSphere</title>
      <Navbar />

      <div className="quick-search">
        <div className="quick-search-inner">
          <h1>Where do you want to go next?</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              explore(search);
            }}
          >
            <SuggestField
              label="City, state or country"
              value={search}
              onChange={setSearch}
              onPick={explore}
              maxLength={80}
              required
            />
            <button type="submit" className="button">Explore</button>
          </form>
        </div>
      </div>

      <main className="page dashboard">
        <section aria-labelledby="features-title">
          <h2 id="features-title">What do you need?</h2>
          <FeatureGrid scrapbookPath={trips[0] && `/trips/${trips[0]._id}#scrapbook`} />
        </section>

        <section aria-labelledby="popular-title">
          <h2 id="popular-title">Look inside a destination</h2>
          <PopularPlaces />
        </section>

        {trips.length > 0 && (
          <section aria-labelledby="recent-title">
            <div className="section-header">
              <h2 id="recent-title">Recent trips</h2>
              <Link to="/trips">See all {trips.length}</Link>
            </div>
            <div className="trip-grid">
              {trips.slice(0, RECENT_COUNT).map((trip) => (
                <TripCard key={trip._id} trip={trip} />
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}

export default Dashboard;
