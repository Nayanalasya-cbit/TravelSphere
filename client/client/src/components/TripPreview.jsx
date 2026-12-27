import { useEffect, useState } from "react";
import BudgetCheck from "./BudgetCheck";
import DishCard from "./guide/DishCard";
import Phrases from "./guide/Phrases";
import LoadState from "./LoadState";
import Weather from "./Weather";
import { useSharedData } from "../hooks/useSharedData";
import { POPULAR, destinationPath, destinationSlug } from "../utils/destinations";
import { guidePath } from "../utils/guide";
import { formatMoney } from "../utils/itinerary";
import { cityOf, findPlace, usePlaces } from "../utils/places";
import "../pages/Destination.css";
import "../pages/Guide.css";
import "./TripPreview.css";

const TYPING_PAUSE_MS = 600;
const SHOWN_PLACES = 6;
const SHOWN_DISHES = 4;
const GUIDE_TABS = { outfits: "overview", food: "food", language: "phrases" };
const TABS = [
  { key: "places", label: "Places" },
  { key: "weather", label: "Best time" },
  { key: "outfits", label: "Outfits" },
  { key: "food", label: "Food" },
  { key: "language", label: "Language" },
];

// The destination once typing has stopped, so half a word never costs an AI request.
// Known places load by themselves. Anything else waits until the user asks for it.
function useSettledPlace(text) {
  const names = usePlaces(true);
  const [settled, setSettled] = useState(text);
  const [asked, setAsked] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const isSettled = settled === text;
  const known = isSettled ? findPlace(names, text) : undefined;
  const place = known ?? (asked === text ? text : "");

  return { place, canAsk: isSettled && !place && text.length > 1, ask: () => setAsked(text) };
}

function GuideTab({ place, tab }) {
  const state = useSharedData("/api/guides", { destination: place });
  const { data } = state;
  if (!data) {
    return <LoadState state={state} loadingText="Writing a short guide. This can take half a minute." />;
  }

  return (
    <>
      {tab === "outfits" && <ul className="tips">{data.packing.map(({ text }) => <li key={text}>{text}</li>)}</ul>}
      {tab === "food" && (
        <ul className="dish-grid">
          {data.dishes.slice(0, SHOWN_DISHES).map((dish) => (
            <DishCard key={dish.name} dish={dish} currency={data.currency} />
          ))}
        </ul>
      )}
      {tab === "language" && <Phrases guide={data} />}
      <p className="hint">
        Written by AI, so check anything important.{" "}
        <a href={guidePath(place, GUIDE_TABS[tab])} target="_blank" rel="noreferrer">
          Open the full guide in a new tab
        </a>
      </p>
    </>
  );
}

function PlacesTab({ place, state }) {
  if (!state.data) {
    return (
      <LoadState
        state={state}
        loadingText={`Finding places in ${cityOf(place)}. A new destination can take half a minute.`}
      />
    );
  }

  const { subPlaces, isCurated } = state.data;
  return (
    <>
      <ul className="preview-places">
        {subPlaces.slice(0, SHOWN_PLACES).map((item) => (
          <li key={item.id}>
            {item.photo ? <img src={item.photo.url} alt="" loading="lazy" /> : <span className="no-photo" />}
            <div>
              <strong>{item.name}</strong>
              <p>{item.vibe}</p>
              <p className="muted">
                {formatMoney(item.avgDailyCost)} a day
                {item.photo && (
                  <>
                    {", "}
                    <a href={item.photo.creditUrl} target="_blank" rel="noreferrer">photo credit</a>
                  </>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="hint">
        {isCurated && "Curated list. Verify timings and entry fees. "}
        <a href={destinationPath(place)} target="_blank" rel="noreferrer">
          {subPlaces.length > SHOWN_PLACES
            ? `See all ${subPlaces.length} places in a new tab`
            : "Open the explorer in a new tab"}
        </a>
      </p>
    </>
  );
}

// Fills the plan side of the form until there is an itinerary.
// Links open in a new tab, so nobody loses a half-filled form.
function TripPreview({
  destination,
  budget,
  days,
  currency,
  travellers,
  onChangeTravellers,
  onPickDestination,
  dailyFood,
}) {
  const [tab, setTab] = useState("places");
  const { place, canAsk, ask } = useSettledPlace(destination.trim());
  const places = useSharedData(place && `/api/destinations/${destinationSlug(place)}`);
  const city = cityOf(place || destination).trim();

  return (
    <div className="trip-preview">
      <BudgetCheck
        place={city}
        places={places.data?.subPlaces ?? null}
        budget={Number(budget)}
        days={Number(days)}
        currency={currency}
        travellers={travellers}
        onChangeTravellers={onChangeTravellers}
        dailyFood={dailyFood}
      />

      {!destination.trim() && (
        <div className="ideas">
          <p className="muted">
            Enter a destination to see its best places, weather, food and phrases here. Or try:
          </p>
          {POPULAR.map((name) => (
            <button
              key={name}
              type="button"
              className="chip"
              onClick={() => onPickDestination(name)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {canAsk && (
        <button type="button" className="button secondary" onClick={ask}>
          Show places in {city}
        </button>
      )}

      {place && (
        <section aria-labelledby="preview-title">
          <h3 id="preview-title">A first look at {city}</h3>
          <div className="chips" role="group" aria-label={`About ${city}`}>
            {TABS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                className="chip"
                aria-pressed={tab === key}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "places" && <PlacesTab place={place} state={places} />}
          {tab === "weather" && <Weather place={place} />}
          {["outfits", "food", "language"].includes(tab) && <GuideTab place={place} tab={tab} />}
        </section>
      )}
    </div>
  );
}

export default TripPreview;
