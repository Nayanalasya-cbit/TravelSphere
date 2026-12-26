import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ItineraryEditor from "./ItineraryEditor";
import MapPanel from "./MapPanel";
import PhotoPicker from "./PhotoPicker";
import SuggestField from "./SuggestField";
import api, { getErrorMessage } from "../api/client";
import { uploadImage, IMAGE_TYPES } from "../api/uploadImage";
import {
  CURRENCIES,
  MAX_AI_DAYS,
  findPlanProblem,
  formatMoney,
  toPayload,
  totalCost,
} from "../utils/itinerary";
import { cityOf } from "../utils/places";

// Gemini plus one map lookup per second for new places.
const PLANNING_TIMEOUT_MS = 180_000;

const describeIdeas = (city) => [
  `The main sights of ${city}, good food and time to wander.`,
  `${city} at an easy pace, with long lunches and no early mornings.`,
  `First time in ${city}, so the famous places come first.`,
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
  const [photo, setPhoto] = useState(null); // { file, previewUrl } or { found }
  const [photoPlace, setPhotoPlace] = useState(""); // what the photo finder shows
  const [itinerary, setItinerary] = useState(trip?.itinerary ?? start?.itinerary ?? null);
  const [openStop, setOpenStop] = useState(null);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [planning, setPlanning] = useState(null); // null, "generate" or "optimize"
  const [planNotice, setPlanNotice] = useState("");
  const [aiError, setAiError] = useState(null); // { kind, message }

  // Planning blocks saving, so a late answer can't be lost or half saved.
  const isBusy = saving || planning !== null;

  const previewUrl = photo?.previewUrl;
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  const editItinerary = (changed) => {
    setItinerary(changed);
    setFormError(""); // it may describe a mistake that was just fixed
  };

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  const updateField = (e) => {
    setField(e.target.name, e.target.value);
  };

  const pickDestination = (place) => {
    setForm((current) => ({
      ...current,
      destination: place,
      title: current.title || `Trip to ${cityOf(place)}`,
    }));
    if (!trip) setPhotoPlace(place);
  };

  const pickInTitle = (place, start) => {
    const before = form.title.slice(0, start) || "Trip to ";
    setField("title", `${before}${cityOf(place)}`);

    if (!form.destination.trim()) {
      setField("destination", place);
      if (!trip) setPhotoPlace(place);
    }
  };

  const pickInDescription = (place, start) =>
    setField("description", `${form.description.slice(0, start)}${cityOf(place)}`);

  const choosePhoto = (e) => {
    const [file] = e.target.files;
    setPhoto(file ? { file, previewUrl: URL.createObjectURL(file) } : null);
  };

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
      };

      // Send image only when a new photo was chosen.
      // Leaving it out tells the server to keep the current one.
      if (photo?.file) payload.image = await uploadImage(photo.file);
      if (photo?.found) {
        const copied = await api.post("/api/photos/import", { title: photo.found.title });
        payload.image = copied.data.imageUrl;
        payload.imageCredit = copied.data.credit;
      }

      const res = trip
        ? await api.put(`/api/trips/${trip._id}`, payload)
        : await api.post("/api/trips", payload);

      navigate(`/trips/${res.data.trip._id}`);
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
  const shownPhoto = previewUrl || photo?.found?.thumbUrl || trip?.image;
  const city = cityOf(form.destination).trim();

  let saveLabel = trip ? "Save changes" : "Save trip";
  if (saving) saveLabel = "Saving...";

  return (
    <form className="trip-form" onSubmit={saveTrip}>
      <section className="trip-form-details" aria-labelledby="details-title">
        <h2 id="details-title">Details</h2>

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
          hint="A city or region, such as Goa or Kyoto"
          value={form.destination}
          onChange={(value) => setField("destination", value)}
          onPick={pickDestination}
          maxLength={120}
          required
        />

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
            <p className="hint">Or start with one of these:</p>
            {describeIdeas(city).map((idea) => (
              <button
                key={idea}
                type="button"
                className="text-button"
                onClick={() => setField("description", idea)}
              >
                {idea}
              </button>
            ))}
          </div>
        )}

        <label className="field">
          Photo (optional)
          {shownPhoto && <img src={shownPhoto} alt="" className="photo-preview" />}
          <input
            key={photo?.found?.title} // choosing a found photo empties the file box
            type="file"
            accept={IMAGE_TYPES}
            onChange={choosePhoto}
          />
          <small>
            {trip?.image ? "Leave empty to keep the current photo." : "Upload your own, or find one below."}
          </small>
        </label>

        {photoPlace ? (
          <PhotoPicker
            key={photoPlace}
            place={photoPlace}
            selectedTitle={photo?.found?.title}
            onSelect={(found) => setPhoto(found && { found })}
          />
        ) : (
          city && (
            <button
              type="button"
              className="button secondary"
              onClick={() => setPhotoPlace(form.destination.trim())}
            >
              See photos of {city}
            </button>
          )
        )}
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

        {!itinerary && (
          <p>
            Get a day-by-day plan with every place checked on the map. You can also save the
            trip now and plan later.
          </p>
        )}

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
            Fill in the destination, budget and days first. Plans cover up to {MAX_AI_DAYS} days.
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
