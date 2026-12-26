import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import SuggestField from "../components/SuggestField";
import api, { getErrorMessage } from "../api/client";
import { cityOf } from "../utils/places";
import { MONTHS } from "../utils/planner";
import "./Destination.css";

const DIETS = [
  { key: "veg", label: "Vegetarian" },
  { key: "vegan", label: "Vegan" },
  { key: "non-veg", label: "Non-veg" },
  { key: "halal", label: "Halal" },
];

const WHERE = {
  street: "Street food",
  restaurant: "Restaurant",
  either: "Street or restaurant",
};

function GuideContent({ place, guide }) {
  const [diet, setDiet] = useState("");
  const dishes = guide.dishes.filter(({ diets }) => !diet || diets.includes(diet));

  return (
    <div className="guide">
      <section>
        <h2>What to pack and wear</h2>
        <ul>{guide.outfits.map((tip) => <li key={tip}>{tip}</li>)}</ul>
      </section>

      <section>
        <h2>Customs and tipping</h2>
        <ul>{guide.etiquette.map((tip) => <li key={tip}>{tip}</li>)}</ul>
        <h2>Getting around</h2>
        <ul>{guide.transport.map((tip) => <li key={tip}>{tip}</li>)}</ul>
      </section>

      <section className="wide">
        <h2>What to eat in {cityOf(place)}</h2>
        <div className="chips" role="group" aria-label="Diet">
          <button type="button" className="chip" aria-pressed={!diet} onClick={() => setDiet("")}>
            Everything
          </button>
          {DIETS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className="chip"
              aria-pressed={diet === key}
              onClick={() => setDiet(key)}
            >
              {label}
            </button>
          ))}
        </div>
        {dishes.length === 0 && <p>No dish in this guide is marked for that diet.</p>}
        <ul className="dishes">
          {dishes.map((dish) => (
            <li key={dish.name}>
              <h3>{dish.name}</h3>
              <p>{dish.description}</p>
              <p className="muted">
                {WHERE[dish.where]}, {dish.price}
              </p>
            </li>
          ))}
        </ul>
        {diet && (
          <p className="message warning">
            Recipes differ from place to place. Always ask about ingredients, above all if you
            have an allergy.
          </p>
        )}
      </section>

      <section className="wide">
        <h2>Useful phrases in {guide.language}</h2>
        <div className="table-scroll">
          <table className="phrases">
            <thead>
              <tr>
                <th scope="col">English</th>
                <th scope="col">Local</th>
                <th scope="col">Sounds like</th>
              </tr>
            </thead>
            <tbody>
              {guide.phrases.map((phrase) => (
                <tr key={phrase.meaning}>
                  <td>{phrase.meaning}</td>
                  <td>{phrase.local}</td>
                  <td>{phrase.pronunciation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="hint wide">
        Written by AI, so check anything important. For visas, safety and emergencies, use your
        government&apos;s official travel website.
      </p>
    </div>
  );
}

function Guide() {
  const [searchParams, setSearchParams] = useSearchParams();
  const place = searchParams.get("place") ?? "";
  const month = searchParams.get("month") ?? "";
  const key = `${place}|${month}`;

  const [form, setForm] = useState({ place, month });
  const [result, setResult] = useState({}); // { key, guide } or { key, error }

  // The address decides what is shown, so a guide can be bookmarked or shared.
  useEffect(() => {
    if (!place) return undefined;
    let ignore = false;

    api
      .post("/api/guides", { destination: place, ...(month && { month: Number(month) }) })
      .then((res) => {
        if (!ignore) setResult({ key, guide: res.data });
      })
      .catch((err) => {
        if (!ignore) setResult({ key, error: getErrorMessage(err, "Could not load the guide.") });
      });

    return () => {
      ignore = true;
    };
  }, [key, place, month]);

  const { guide, error } = result.key === key ? result : {};
  const isLoading = place && !guide && !error;

  return (
    <>
      <title>Local guide | TravelSphere</title>
      <Navbar />

      <main className="page">
        <Link to="/dashboard" className="back-link">Home</Link>
        <h1>{place ? `Get ready for ${cityOf(place)}` : "Get ready for your trip"}</h1>

        <form
          className="guide-form"
          onSubmit={(e) => {
            e.preventDefault();
            setSearchParams({
              place: form.place.trim(),
              ...(form.month && { month: form.month }),
            });
          }}
        >
          <SuggestField
            label="Going to"
            value={form.place}
            onChange={(value) => setForm((current) => ({ ...current, place: value }))}
            onPick={(value) => setForm((current) => ({ ...current, place: value }))}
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
          <button type="submit" className="button" disabled={Boolean(isLoading)}>
            Show guide
          </button>
        </form>

        {isLoading && <p role="status">Writing your guide. This can take up to half a minute.</p>}
        {error && (
          <div className="message error" role="alert">
            <p>{error}</p>
            <button className="button" onClick={() => window.location.reload()}>Try again</button>
          </div>
        )}
        {guide && <GuideContent key={key} place={place} guide={guide} />}
      </main>
    </>
  );
}

export default Guide;
