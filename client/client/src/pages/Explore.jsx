import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import DestinationResults from "../components/DestinationResults";
import Navbar from "../components/Navbar";
import SuggestField from "../components/SuggestField";
import TripEstimate from "../components/TripEstimate";
import api, { getErrorMessage } from "../api/client";
import { CURRENCIES } from "../utils/itinerary";
import { MONTHS } from "../utils/planner";
import "./Explore.css";

const MODES = [
  { key: "budget", label: "I have a budget", hint: "Where can I go?" },
  { key: "place", label: "I have a place", hint: "What will it cost?" },
  { key: "both", label: "I have both", hint: "Is it enough?" },
  { key: "duration", label: "I'm flexible on days", hint: "How long can I stay?" },
];

const SUBMIT_LABELS = {
  budget: "Find places I can afford",
  place: "Work out the cost",
  both: "Check my budget",
  duration: "Work out my days",
};

const readOrigin = () => {
  try {
    return localStorage.getItem("origin") ?? "";
  } catch {
    return "";
  }
};

function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const asked = searchParams.get("mode");
  const mode = MODES.some(({ key }) => key === asked) ? asked : "both";
  // The mode lives in the address, so the cards on the home page can link to it.
  const setMode = (key) => setSearchParams({ mode: key }, { replace: true });
  const [form, setForm] = useState({
    origin: readOrigin(),
    destination: "",
    budget: "",
    currency: "INR",
    days: "",
    travellers: "1",
    month: "",
  });
  const [result, setResult] = useState(null); // { kind, request, data }
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const updateField = (e) => setField(e.target.name, e.target.value);

  const needsPlace = mode !== "budget";
  const needsBudget = mode !== "place";
  const asksDays = mode !== "duration"; // there, the budget decides the days

  // Takes the mode and form as arguments, because state set just before a call isn't there yet.
  const search = async (chosenMode, values) => {
    setError("");
    setLoading(true);

    const request = {
      origin: values.origin,
      currency: values.currency,
      travellers: Number(values.travellers),
      ...(values.month && { month: Number(values.month) }),
      ...(chosenMode !== "duration" && values.days && { days: Number(values.days) }),
      ...(chosenMode !== "budget" && { destination: values.destination }),
      ...(chosenMode !== "place" && { budget: Number(values.budget) }),
    };
    const kind = chosenMode === "budget" ? "discover" : "estimate";

    try {
      const res = await api.post(`/api/planner/${kind}`, request);
      setResult({ kind, request, data: res.data });

      try {
        localStorage.setItem("origin", values.origin);
      } catch {
        // Only a convenience for next time.
      }
    } catch (err) {
      setResult(null);
      setError(getErrorMessage(err, "Could not work this out. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const searchWith = (chosenMode, changes) => {
    const values = { ...form, ...changes };
    setMode(chosenMode);
    setForm(values);
    window.scrollTo({ top: 0, behavior: "smooth" });
    search(chosenMode, values);
  };

  return (
    <>
      <title>Trip budget | TravelSphere</title>
      <Navbar />

      <main className="page">
        <Link to="/dashboard" className="back-link">Home</Link>
        <h1>What can your budget do?</h1>

        <div className="explore">
          <form
            className="explore-form"
            onSubmit={(e) => {
              e.preventDefault();
              search(mode, form);
            }}
          >
            <fieldset className="modes">
              <legend className="visually-hidden">What do you know already?</legend>
              {MODES.map(({ key, label, hint }) => (
                <label key={key}>
                  <input
                    type="radio"
                    name="mode"
                    checked={mode === key}
                    onChange={() => {
                      setMode(key);
                      setResult(null);
                      setError("");
                    }}
                  />
                  <span>
                    <strong>{label}</strong>
                    <small>{hint}</small>
                  </span>
                </label>
              ))}
            </fieldset>

            <SuggestField
              label="Starting from"
              value={form.origin}
              onChange={(value) => setField("origin", value)}
              onPick={(place) => setField("origin", place)}
              maxLength={120}
              required
            />

            {needsPlace && (
              <SuggestField
                label="Going to"
                value={form.destination}
                onChange={(value) => setField("destination", value)}
                onPick={(place) => setField("destination", place)}
                maxLength={120}
                required
              />
            )}

            <div className="field-row">
              {needsBudget && (
                <label className="field">
                  Total budget
                  <input
                    type="number"
                    name="budget"
                    value={form.budget}
                    onChange={updateField}
                    min="1"
                    step="any"
                    required
                  />
                </label>
              )}
              <label className="field">
                Currency
                <select name="currency" value={form.currency} onChange={updateField}>
                  {CURRENCIES.map((currency) => (
                    <option key={currency}>{currency}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="field-row">
              <label className="field">
                Travellers
                <input
                  type="number"
                  name="travellers"
                  value={form.travellers}
                  onChange={updateField}
                  min="1"
                  max="20"
                  step="1"
                  required
                />
              </label>
              {asksDays && (
                <label className="field">
                  Days
                  <input
                    type="number"
                    name="days"
                    value={form.days}
                    onChange={updateField}
                    min="1"
                    max="30"
                    step="1"
                    required
                  />
                </label>
              )}
              <label className="field">
                Month
                <select name="month" value={form.month} onChange={updateField}>
                  <option value="">Any</option>
                  {MONTHS.map((month, index) => (
                    <option key={month} value={index + 1}>{month}</option>
                  ))}
                </select>
              </label>
            </div>
            <button type="submit" className="button accent wide" disabled={loading}>
              {loading ? "Working it out..." : SUBMIT_LABELS[mode]}
            </button>
          </form>

          <div className="explore-result" aria-live="polite" aria-busy={loading}>
            {error && <div className="message error" role="alert">{error}</div>}
            {loading && <p>Looking up typical prices. This can take up to half a minute.</p>}

            {!loading && !result && !error && (
              <p className="muted">
                Your budget should cover everyone, for the whole trip, including getting there.
              </p>
            )}

            {!loading && result?.kind === "estimate" && (
              <TripEstimate
                request={result.request}
                estimate={result.data}
                onChangeRequest={(changes) => searchWith("both", changes)}
              />
            )}
            {!loading && result?.kind === "discover" && (
              <DestinationResults
                results={result.data}
                currency={result.request.currency}
                onCheck={(destination) => searchWith("both", { destination })}
              />
            )}
          </div>
        </div>
      </main>
    </>
  );
}

export default Explore;
