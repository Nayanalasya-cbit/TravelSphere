import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ItineraryEditor from "./ItineraryEditor";
import MapPanel from "./MapPanel";
import PhotoChooser from "./PhotoChooser";
import SuggestField from "./SuggestField";
import TripPreview from "./TripPreview";
import api, { getErrorMessage } from "../api/client";
import {
  CURRENCIES,
  MAX_AI_DAYS,
  findPlanProblem,
  formatMoney,
  toPayload,
  totalCost,
} from "../utils/itinerary";
import { cityOf } from "../utils/places";
import { plural } from "../utils/planner";
import { NO_PHOTOS, saveCover, saveToScrapbook } from "../utils/tripPhotos";

// Gemini plus one map lookup per second for new places.
const PLANNING_TIMEOUT_MS = 180_000;

const describeIdeas = (city) => [
  { label: "Main sights", text: `The main sights of ${city}, good food and time to wander.` },
  {
    label: "Easy pace",
    text: `${city} at an easy pace, with long lunches and no early mornings.`,
  },
  { label: "First visit", text: `First time in ${city}, so the famous places come first.` },
];

// Creates a trip, or edits the one passed in. start can fill in some fields of a new one.
function TripForm({ trip, start }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: trip?.title ?? start?.title ?? (start ? `Trip to ${cityOf(start.destination)}` : ""),
    destination: trip?.destination ?? start?.destination ?? "",
    description: trip?.description ?? start?.description ?? "",
    budget: trip?.budget ?? start?.budget ?? "",
    currency: trip?.currency ?? start?.currency ?? "INR",
    days: trip?.days ?? start?.days ?? "",
  });
  const [photos, setPhotos] = useState(NO_PHOTOS);
  const [photoSearch, setPhotoSearch] = useState(null); // see PhotoChooser
  const [itinerary, setItinerary] = useState(trip?.itinerary ?? start?.itinerary ?? null);
  // Only for the budget check. Who shares the costs is set on the trip page.
  const [travellers, setTravellers] = useState(
    String(start?.travellers ?? (trip?.members?.length || 1))
  );
  const [openStop, setOpenStop] = useState(null);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [planning, setPlanning] = useState(null); // null, "generate" or "optimize"
  const [planNotice, setPlanNotice] = useState("");
  const [aiError, setAiError] = useState(null); // { kind, message }

  // Planning blocks saving, so a late answer can't be lost or half saved.
  const isBusy = saving || planning !== null;

  const editItinerary = (changed) => {
    setItinerary(changed);
    setFormError(""); // it may describe a mistake that was just fixed
  };

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const updateField = (e) => {
    setField(e.target.name, e.target.value);
  };

  // A new trip shows photos right away. An existing one waits until a place is chosen.
  const searchPhotosOf = (place) => {
    if (!trip) setPhotoSearch({ query: place, place: "", isWholeTrip: true });
  };

  const pickDestination = (place) => {
    setForm((current) => ({
      ...current,
      destination: place,
      title: current.title || `Trip to ${cityOf(place)}`,
    }));
    searchPhotosOf(place);
  };

  const pickInTitle = (place, start) => {
    const before = form.title.slice(0, start) || "Trip to ";
    setField("title", `${before}${cityOf(place)}`);

    if (!form.destination.trim()) {
      setField("destination", place);
      searchPhotosOf(place);
    }
  };

  const pickInDescription = (place, start) =>
    setField("description", `${form.description.slice(0, start)}${cityOf(place)}`);

  const saveTrip = async (e) => {
    e.preventDefault();
    setFormError("");

    const problem = itinerary && findPlanProblem(itinerary);
    if (problem) {
      setFormError(problem.message);
      if (problem.stopIndex !== null) setOpenStop(problem);
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...form,
        budget: Number(form.budget),
        days: Number(form.days),
        itinerary: itinerary && toPayload(itinerary), // null means "no plan"
        // Empty without a new photo, which tells the server to keep the current one.
        ...(await saveCover(photos)),
      };

      const res = trip
        ? await api.put(`/api/trips/${trip._id}`, payload)
        : await api.post("/api/trips", payload);

      const tripId = res.data.trip._id;
      const failed = await saveToScrapbook(tripId, photos);
      navigate(`/trips/${tripId}`, {
        state: failed > 0 && {
          notice: `The trip is saved, but ${plural(failed, "photo")} couldn't be uploaded. Add ${failed === 1 ? "it" : "them"} again in the scrapbook.`,
        },
      });
    } catch (err) {
      setFormError(getErrorMessage(err, "Could not save the trip."));
      setSaving(false);
    }
  };

  // Runs one planning request. The current plan stays until a new one arrives.
  const plan = async (kind, path, body, describe) => {
    setAiError(null);
    setPlanNotice("");
    setPlanning(kind);

    try {
      const res = await api.post(path, body, { timeout: PLANNING_TIMEOUT_MS });

      setItinerary(res.data.itinerary);
      setOpenStop(null);
      setPlanNotice(describe(res.data));
    } catch (err) {
      setAiError({ kind, message: getErrorMessage(err, "Could not plan this trip.") });
    } finally {
      setPlanning(null);
    }
  };

  const generateItinerary = () =>
    plan(
      "generate",
      "/api/ai/itinerary",
      {
        destination: form.destination,
        budget: Number(form.budget),
        currency: form.currency,
        days: Number(form.days),
      },
      ({ skipped }) => {
        const notFound = skipped
          .filter(({ reason }) => reason === "not_found")
          .map(({ name }) => name);
        return notFound.length > 0
          ? `Left out because the map couldn't find them: ${notFound.join(", ")}.`
          : "";
      }
    );

  const optimizeItinerary = () => {
    const problem = findPlanProblem(itinerary);
    if (problem) {
      setAiError({ kind: "optimize", message: problem.message });
      if (problem.stopIndex !== null) setOpenStop(problem);
      return;
    }

    plan(
      "optimize",
      "/api/ai/optimize",
      { destination: form.destination, itinerary: toPayload(itinerary) },
      ({ travelMinutes: { before, after } }) => {
        if (after === before) return "No shorter route found, so travel time stays the same.";

        const change = `Travel between stops: about ${before} min before, ${after} min now.`;
        return after < before
          ? change
          : `${change} Some days were over 10 hours, so stops were spread out.`;
      }
    );
  };

  const canGenerate =
    form.destination.trim() &&
    Number(form.budget) > 0 &&
    Number(form.days) >= 1 &&
    Number(form.days) <= MAX_AI_DAYS;

  const daysMismatch = itinerary && Number(form.days) !== itinerary.days.length;
  const cost = itinerary ? totalCost(itinerary) : 0;
  const isOverBudget = Number(form.budget) > 0 && cost > Number(form.budget);
  const city = cityOf(form.destination).trim();

  const stopNames = [
    ...new Set((itinerary?.days ?? []).flatMap((day) => day.stops.map((stop) => stop.name.trim()))),
  ].filter(Boolean);

  const summary = [
    form.title.trim() || (city ? `Trip to ${city}` : "New trip"),
    Number(form.days) > 0 && plural(Number(form.days), "day"),
    Number(form.budget) > 0 && formatMoney(form.budget, form.currency),
  ].filter(Boolean);

  let saveLabel = trip ? "Save changes" : "Save trip";
  if (saving) saveLabel = "Saving...";

  return (
    <form className="trip-form" onSubmit={saveTrip}>
      <section className="trip-form-details" aria-labelledby="details-title">
        <h2 id="details-title">Details</h2>

        <div className="field-pair">
          <SuggestField
            label="Trip name"
            value={form.title}
            onChange={(value) => setField("title", value)}
            onPick={pickInTitle}
            maxLength={120}
            required
          />
          <SuggestField
            label="Destination"
            placeholder="Goa or Kyoto"
            value={form.destination}
            onChange={(value) => setField("destination", value)}
            onPick={pickDestination}
            maxLength={120}
            required
          />
        </div>

        <div className="field-row">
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

          <label className="field">
            Budget
            <input
              type="number"
              name="budget"
              value={form.budget}
              onChange={updateField}
              min="0.01"
              step="any"
              required
            />
          </label>

          <label className="field">
            Currency
            <select
              name="currency"
              value={form.currency}
              onChange={updateField}
              disabled={Boolean(itinerary)}
            >
              {CURRENCIES.map((currency) => (
                <option key={currency}>{currency}</option>
              ))}
            </select>
          </label>
        </div>
        {itinerary && (
          <p className="hint">Remove the itinerary to change currency. Costs aren&apos;t converted.</p>
        )}

        <SuggestField
          label="Description"
          multiline
          value={form.description}
          onChange={(value) => setField("description", value)}
          onPick={pickInDescription}
          maxLength={2000}
          required
        />
        {city && !form.description && (
          <div className="ideas">
            <span className="hint">Fill in for me:</span>
            {describeIdeas(city).map(({ label, text }) => (
              <button
                key={label}
                type="button"
                className="chip"
                onClick={() => setField("description", text)}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <PhotoChooser
          photos={photos}
          onChange={setPhotos}
          currentImage={trip?.image}
          search={photoSearch}
          onSearch={setPhotoSearch}
          city={city}
          stopNames={stopNames}
        />
      </section>

      <section className="trip-form-plan" aria-labelledby="plan-title">
        <div className="page-header">
          <h2 id="plan-title">Itinerary</h2>
          {itinerary && (
            <button
              type="button"
              className="text-button danger"
              onClick={() => {
                setItinerary(null);
                setPlanNotice("");
              }}
              disabled={isBusy}
            >
              Remove itinerary
            </button>
          )}
        </div>

        <div className="button-row">
          <button
            type="button"
            className={itinerary ? "button secondary" : "button accent"}
            onClick={generateItinerary}
            disabled={isBusy || !canGenerate}
          >
            {itinerary ? "Replace with a new plan" : "Plan my days"}
          </button>
          {itinerary && (
            <button
              type="button"
              className="button secondary"
              onClick={optimizeItinerary}
              disabled={isBusy || !form.destination.trim()}
            >
              Check places and shorten route
            </button>
          )}
        </div>
        {!canGenerate && (
          <p className="hint">
            To plan your days, fill in the destination, days and budget first. Plans cover up to{" "}
            {MAX_AI_DAYS} days. You can also save now and plan later.
          </p>
        )}

        {planning && (
          <div className="message planning" role="status">
            <p>
              <strong>
                {planning === "generate" ? "Planning your days" : "Working out the route"}
              </strong>
            </p>
            <p>The AI picks places, then each one is checked on the map. New places take longest.</p>
            <div className="road" aria-hidden="true" />
          </div>
        )}

        {planNotice && <div className="message" role="status">{planNotice}</div>}

        {aiError && (
          <div className="message error" role="alert">
            <p>{aiError.message}</p>
            <button
              type="button"
              className="button"
              onClick={aiError.kind === "optimize" ? optimizeItinerary : generateItinerary}
              disabled={isBusy || (aiError.kind === "generate" && !canGenerate)}
            >
              Try again
            </button>
          </div>
        )}

        {!itinerary && (
          <TripPreview
            destination={form.destination}
            budget={form.budget}
            days={form.days}
            currency={form.currency}
            travellers={travellers}
            onChangeTravellers={setTravellers}
            onPickDestination={pickDestination}
            dailyFood={start?.dailyFood}
          />
        )}

        {itinerary && (
          <>
            <p className={isOverBudget ? "message warning" : ""}>
              Stops cost about <strong>{formatMoney(cost, form.currency)}</strong>
              {isOverBudget && `, over your budget of ${formatMoney(form.budget, form.currency)}`}
              .
            </p>
            <MapPanel itinerary={itinerary} />
            <ItineraryEditor
              itinerary={itinerary}
              currency={form.currency}
              openStop={openStop}
              onOpenStop={setOpenStop}
              onChange={editItinerary}
            />
          </>
        )}
      </section>

      <div className="save-bar">
        <p className="save-summary">{summary.join(" • ")}</p>
        {daysMismatch && (
          <p className="message warning" role="alert">
            The plan has {itinerary.days.length} day(s) but the trip has {form.days || "no"}{" "}
            day(s). Make a new plan, remove it, or change the days back.
          </p>
        )}
        {formError && <p className="message error" role="alert">{formError}</p>}
        <button type="submit" className="button" disabled={isBusy || Boolean(daysMismatch)}>
          {saveLabel}
        </button>
      </div>
    </form>
  );
}

export default TripForm;
