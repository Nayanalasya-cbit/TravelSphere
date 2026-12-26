import { Link, Navigate } from "react-router-dom";
import Brand from "../components/Brand";
import FeatureGrid from "../components/FeatureGrid";
import "../components/Itinerary.css";
import "./Home.css";

// Day 1 of a real plan the app made for Goa.
const EXAMPLE_STOPS = ["Gunpowder", "Chapora Fort", "Vagator Beach", "Anjuna Beach"];

const STEPS = [
  {
    title: "AI suggests places",
    text: "Tell it where, how long and how much. It returns more places than you need.",
  },
  {
    title: "The map checks them",
    text: "Each one is looked up on OpenStreetMap or Wikipedia. You see which ones were not found.",
  },
  {
    title: "The route is worked out",
    text: "Nearby places share a day, in an order that cuts travel and fits your budget.",
  },
];

function Home() {
  if (localStorage.getItem("token")) return <Navigate to="/dashboard" replace />;

  return (
    <div className="home">
      <header className="home-nav">
        <Brand />
        <Link to="/login">Log in</Link>
      </header>

      <main>
        <section className="hero">
          <div className="hero-text">
            <h1>Trips that make sense on the map</h1>
            <p>
              TravelSphere plans your days with AI, checks every place on a real map, and
              puts the stops in an order you can actually travel.
            </p>
            <Link to="/register" className="button accent">Create a free account</Link>
          </div>

          <figure className="sign hero-sign">
            <div className="sign-inner">
              <p className="hero-place">Goa</p>
              <p className="hero-day">Day 1</p>
              <ol className="route on-sign">
                {EXAMPLE_STOPS.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ol>
              <p className="hero-left-out">
                Left out: Curlies Beach Shack, not found on the map
              </p>
            </div>
          </figure>
        </section>

        <section className="home-features" aria-labelledby="features-title">
          <h2 id="features-title">What you can do</h2>
          <FeatureGrid />
        </section>

        <section className="steps" aria-labelledby="steps-title">
          <h2 id="steps-title">How a plan is made</h2>
          <ol>
            {STEPS.map(({ title, text }) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
          <p className="muted">
            Then it&apos;s yours to change: rename, reorder, add or remove any stop.
          </p>
        </section>
      </main>

      <footer className="home-credits hint">
        Maps: <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.
        Place locations: OpenStreetMap and Wikipedia. City names:{" "}
        <a href="https://www.geonames.org/">GeoNames</a>, CC BY 4.0. Photos: Wikimedia Commons.
      </footer>
    </div>
  );
}

export default Home;
