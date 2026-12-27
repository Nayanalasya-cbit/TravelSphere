import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  NavLink,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import Food from "../components/guide/Food";
import Gallery from "../components/guide/Gallery";
import Overview from "../components/guide/Overview";
import Phrases from "../components/guide/Phrases";
import PrintGuide from "../components/guide/PrintGuide";
import QuickBar from "../components/guide/QuickBar";
import Navbar from "../components/Navbar";
import SuggestField from "../components/SuggestField";
import Weather from "../components/Weather";
import api from "../api/client";
import { useGuide } from "../hooks/useGuide";
import { useGuideNotes } from "../hooks/useGuideNotes";
import { TABS, findTripFor, guidePath } from "../utils/guide";
import { cityOf } from "../utils/places";
import { MONTHS } from "../utils/planner";
import "./Destination.css";
import "./Guide.css";

function GuideForm({ place, month, trip }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ place, month });
  const setPlace = (value) => setForm((current) => ({ ...current, place: value }));

  return (
    <form
      className="guide-form"
      onSubmit={(e) => {
        e.preventDefault();
        const next = form.place.trim();
        // A trip belongs to one place, so another place starts without it.
        navigate(guidePath(next, "overview", { month: form.month, trip: next === place && trip }));
      }}
    >
      <SuggestField
        label="Going to"
        value={form.place}
        onChange={setPlace}
        onPick={setPlace}
        maxLength={120}
        required
      />
      <label className="field">
        Month
        <select
          value={form.month}
          onChange={(e) => setForm((current) => ({ ...current, month: e.target.value }))}
        >
          <option value="">Any</option>
          {MONTHS.map((name, index) => (
            <option key={name} value={index + 1}>{name}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="button">Show guide</button>
    </form>
  );
}

function GuideSkeleton() {
  return (
    <div role="status">
      <p className="guide-loading">
        Writing your guide. The first time for a place can take half a minute.
      </p>
      <ul className="place-grid" aria-hidden="true">
        {[1, 2, 3].map((item) => (
          <li key={item} className="place-card skeleton">
            <div className="place-photo" />
            <div className="place-text">
              <span />
              <span />
              <span />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Give it a key per trip and place, because the notes are read when it opens.
function GuideTabs({ place, month, tab, trip, guide }) {
  const notes = useGuideNotes(trip, place);

  return (
    <>
      {notes.error && <p className="message error page-message" role="alert">{notes.error}</p>}
      {tab === "overview" && <Overview guide={guide} notes={notes} />}
      {tab === "food" && (
        <Food
          key={place}
          place={place}
          guide={guide}
          notes={notes}
          tripCurrency={trip?.currency ?? "INR"}
        />
      )}
      {tab === "phrases" && <Phrases guide={guide} />}
      {tab === "gallery" && <Gallery place={place} month={month} />}
      {tab === "print" && <PrintGuide guide={guide} notes={notes} />}
    </>
  );
}

function GuidePage({ place, month, tab }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const tripParam = searchParams.get("trip");
  const [trips, setTrips] = useState(null); // null while loading
  const { guide, savedAt, error, isLoading, retry } = useGuide(place, month);

  // Only used to choose where notes are saved, so without trips the guide still works.
  useEffect(() => {
    let ignore = false;
    api
      .get("/api/trips/my-trips")
      .then((res) => !ignore && setTrips(res.data))
      .catch(() => !ignore && setTrips([]));
    return () => {
      ignore = true;
    };
  }, []);

  // "none" means the user chose this browser, although a trip would fit.
  const trip =
    tripParam === "none"
      ? undefined
      : (trips?.find(({ _id }) => _id === tripParam) ?? findTripFor(trips ?? [], place));

  // Another tab may have changed the trip's notes since the list was loaded.
  const chooseTrip = (id) => {
    const next = new URLSearchParams(searchParams);
    next.set("trip", id);
    setSearchParams(next, { replace: true, state: { keepScroll: true } });
  };

  return (
    <>
      <section className="guide-weather" aria-labelledby="weather-title">
        <h2 id="weather-title">When to go</h2>
        <Weather place={place} month={Number(month) || undefined} />
      </section>

      {guide && <QuickBar guide={guide} />}

      <div className="guide-nav no-print">
        <nav aria-label="Guide">
          {TABS.map(({ key, label }) => (
            <NavLink
              key={key}
              to={guidePath(place, key, { month, trip: tripParam })}
              state={{ keepScroll: true }}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        {trips?.length > 0 && (
          <label className="field">
            Save my list and dishes to
            <select value={trip?._id ?? "none"} onChange={(e) => chooseTrip(e.target.value)}>
              <option value="none">This browser only</option>
              {trips.map(({ _id, title }) => (
                <option key={_id} value={_id}>{title}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {isLoading && <GuideSkeleton />}
      {error && (
        <div className="message error page-message" role="alert">
          <p>
            {error}
            {savedAt && ` This is your saved copy from ${new Date(savedAt).toLocaleDateString()}.`}
          </p>
          <button type="button" className="button" onClick={retry}>Try again</button>
        </div>
      )}
      {guide && trips && (
        <GuideTabs
          key={`${place}|${trip?._id}`}
          place={place}
          month={month}
          tab={tab}
          trip={trip}
          guide={guide}
        />
      )}
      {guide && (
        <p className="hint guide-source">
          Written by AI, except the weather, emergency numbers and plugs. Check anything
          important, and use your government&apos;s travel website for visas and safety.
        </p>
      )}
    </>
  );
}

function Guide() {
  const { place = "", tab } = useParams();
  const [searchParams] = useSearchParams();
  const { search } = useLocation();
  const month = searchParams.get("month") ?? "";
  const oldPlace = searchParams.get("place"); // links from before the guide had tabs

  if (oldPlace) return <Navigate to={guidePath(oldPlace, "overview", { month })} replace />;
  if (place && !TABS.some(({ key }) => key === tab)) {
    return <Navigate to={`/guide/${encodeURIComponent(place)}/overview${search}`} replace />;
  }

  return (
    <>
      <title>{`${place ? cityOf(place) : "Local"} guide | TravelSphere`}</title>
      <Navbar />

      <main className="page">
        <Link to="/dashboard" className="back-link no-print">Home</Link>
        <h1>{place ? `Get ready for ${cityOf(place)}` : "Get ready for your trip"}</h1>
        <div className="no-print">
          <GuideForm
            key={`${place}|${month}`}
            place={place}
            month={month}
            trip={searchParams.get("trip")}
          />
        </div>
        {place && <GuidePage place={place} month={month} tab={tab} />}
      </main>
    </>
  );
}

export default Guide;
