import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import TripCard from "../components/TripCard";
import ItineraryEditor from "../components/ItineraryEditor";
import api, { getErrorMessage } from "../api/client";
import { uploadImage, IMAGE_TYPES } from "../api/uploadImage";
import { CURRENCIES, MAX_AI_DAYS, toPayload } from "../utils/itinerary";
import "./Dashboard.css";

// Gemini plus one map lookup per second for new places.
const PLANNING_TIMEOUT_MS = 180_000;

const EMPTY_FORM = {
  title: "",
  destination: "",
  description: "",
  budget: "",
  currency: "INR",
  days: "",
};

function Dashboard() {
  const [trips, setTrips] = useState([]);
  const [loadingTrips, setLoadingTrips] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState(EMPTY_FORM);
  const [image, setImage] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0); // new key = empty file input
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  const [itinerary, setItinerary] = useState(null);
  const [planNotice, setPlanNotice] = useState("");
  const [planning, setPlanning] = useState(null); // null, "generate" or "optimize"
  const [aiError, setAiError] = useState(null); // { kind, message }

  // Planning also blocks save, edit and cancel, so a late answer
  // can't land on another trip.
  const isBusy = saving || planning !== null || deletingId !== null;

  useEffect(() => {
    let ignore = false;

    api
      .get("/api/trips/my-trips")
      .then((res) => {
        if (!ignore) setTrips(res.data);
      })
      .catch((err) => {
        if (!ignore) setLoadError(getErrorMessage(err, "Could not load your trips."));
      })
      .finally(() => {
        if (!ignore) setLoadingTrips(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const updateField = (e) => {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const clearImage = () => {
    setImage(null);
    setFileInputKey((key) => key + 1);
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError("");
    setItinerary(null);
    setAiError(null);
    setPlanNotice("");
    clearImage();
  };

  const saveTrip = async (e) => {
    e.preventDefault();
    setFormError("");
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
      if (image) payload.image = await uploadImage(image);

      if (editingId) {
        const res = await api.put(`/api/trips/${editingId}`, payload);
        setTrips((current) =>
          current.map((trip) => (trip._id === editingId ? res.data.trip : trip))
        );
      } else {
        const res = await api.post("/api/trips", payload);
        setTrips((current) => [...current, res.data.trip]);
      }

      resetForm();
    } catch (err) {
      setFormError(getErrorMessage(err, "Could not save the trip."));
    } finally {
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
          ? `Suggested but not found on the map: ${notFound.join(", ")}.`
          : "";
      }
    );

  const optimizeItinerary = () =>
    plan(
      "optimize",
      "/api/ai/optimize",
      { destination: form.destination, itinerary: toPayload(itinerary) },
      ({ travelMinutes: { before, after } }) => {
        if (after === before) return "No shorter route found, so travel time stays the same.";

        const change = `Estimated travel between stops: ${before} min before, ${after} min now.`;
        return after < before
          ? change
          : `${change} Some days were over 10 hours, so stops were spread out.`;
      }
    );

  const editTrip = (trip) => {
    resetForm();
    setEditingId(trip._id);
    setForm({
      title: trip.title,
      destination: trip.destination,
      description: trip.description,
      budget: trip.budget ?? "",
      currency: trip.currency ?? "INR",
      days: trip.days ?? "",
    });
    setItinerary(trip.itinerary ?? null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteTrip = async (id) => {
    setDeleteError("");
    setDeletingId(id);

    try {
      await api.delete(`/api/trips/${id}`);

      setTrips((current) => current.filter((trip) => trip._id !== id));
      if (id === editingId) resetForm();
    } catch (err) {
      setDeleteError(getErrorMessage(err, "Could not delete the trip."));
    } finally {
      setDeletingId(null);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  const canGenerate =
    form.destination.trim() &&
    form.budget &&
    form.days &&
    Number(form.days) <= MAX_AI_DAYS;

  const daysMismatch =
    itinerary && Number(form.days) !== itinerary.days.length;

  let generateLabel = itinerary ? "Regenerate (replaces this plan)" : "Generate AI Itinerary";
  if (planning === "generate") generateLabel = "Planning...";

  let submitLabel = editingId ? "Update Trip" : "Create Trip";
  if (saving) submitLabel = "Saving...";

  return (
    <div>
      <Navbar />

      <div className="dashboard-container">
        <h1 className="dashboard-title">
          TravelSphere Dashboard
        </h1>

        <button onClick={logout}>Logout</button>

        <h2>
          {editingId ? "Update Trip" : "Create Trip"}
        </h2>

        <form className="trip-form" onSubmit={saveTrip}>
          {formError && <div className="form-error" role="alert">{formError}</div>}

          <input
            type="text"
            name="title"
            placeholder="Title"
            value={form.title}
            onChange={updateField}
            maxLength={120}
            required
          />

          <br /><br />

          <input
            type="text"
            name="destination"
            placeholder="Destination"
            value={form.destination}
            onChange={updateField}
            maxLength={120}
            required
          />

          <br /><br />

          <input
            type="text"
            name="description"
            placeholder="Description"
            value={form.description}
            onChange={updateField}
            maxLength={2000}
            required
          />

          <br /><br />

          <input
            type="number"
            name="budget"
            placeholder="Budget"
            value={form.budget}
            onChange={updateField}
            min="0.01"
            step="any"
            required
          />

          <br /><br />

          <select
            name="currency"
            aria-label="Currency"
            value={form.currency}
            onChange={updateField}
            disabled={Boolean(itinerary)}
          >
            {CURRENCIES.map((currency) => (
              <option key={currency}>{currency}</option>
            ))}
          </select>

          {itinerary && (
            <small>Remove the itinerary to change currency. Its costs are not converted.</small>
          )}

          <br /><br />

          <input
            type="number"
            name="days"
            placeholder="Days"
            value={form.days}
            onChange={updateField}
            min="1"
            max="30"
            step="1"
            required
          />

          <br /><br />

          <input
            key={fileInputKey}
            type="file"
            aria-label="Trip photo"
            accept={IMAGE_TYPES}
            onChange={(e) => setImage(e.target.files[0] ?? null)}
          />

          {editingId && <small>Leave the photo empty to keep the current one.</small>}

          <br /><br />

          <button
            type="button"
            onClick={generateItinerary}
            disabled={isBusy || !canGenerate}
          >
            {generateLabel}
          </button>

          {!canGenerate && (
            <small>
              Fill in destination, budget and days (up to {MAX_AI_DAYS}) first.
            </small>
          )}

          {itinerary && (
            <button
              type="button"
              onClick={optimizeItinerary}
              disabled={isBusy || !form.destination.trim()}
            >
              {planning === "optimize" ? "Optimizing..." : "Check places and optimize route"}
            </button>
          )}

          {planning && (
            <p role="status">
              Checking every place on the map. A new destination can take up to two minutes.
            </p>
          )}

          {planNotice && (
            <div className="form-notice" role="status">{planNotice}</div>
          )}

          {aiError && (
            <div className="form-error" role="alert">
              <p>{aiError.message}</p>
              <button
                type="button"
                onClick={aiError.kind === "optimize" ? optimizeItinerary : generateItinerary}
                disabled={isBusy || !canGenerate}
              >
                Try again
              </button>
            </div>
          )}

          {itinerary && (
            <ItineraryEditor
              itinerary={itinerary}
              currency={form.currency}
              budget={form.budget}
              onChange={setItinerary}
              onRemove={() => setItinerary(null)}
            />
          )}

          {daysMismatch && (
            <div className="form-error" role="alert">
              This plan has {itinerary.days.length} day(s) but the trip has{" "}
              {form.days || "no"} day(s). Regenerate the plan, remove it, or change
              the days back.
            </div>
          )}

          <br /><br />

          <button type="submit" disabled={isBusy || Boolean(daysMismatch)}>
            {submitLabel}
          </button>

          {editingId && (
            <button type="button" onClick={resetForm} disabled={isBusy}>
              Cancel
            </button>
          )}
        </form>

        <hr />

        <h2>My Trips</h2>

        {loadingTrips && <p>Loading your trips...</p>}
        {deleteError && <div className="form-error" role="alert">{deleteError}</div>}

        {loadError && (
          <div className="form-error" role="alert">
            <p>{loadError}</p>
            <button onClick={() => window.location.reload()}>Try again</button>
          </div>
        )}

        {!loadingTrips && !loadError && trips.length === 0 && (
          <p>No trips yet. Create your first one above.</p>
        )}

        <div className="trip-grid">
          {trips.map((trip) => (
            <TripCard
              key={trip._id}
              trip={trip}
              onDelete={deleteTrip}
              onEdit={editTrip}
              isDeleting={deletingId === trip._id}
              disabled={isBusy}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
