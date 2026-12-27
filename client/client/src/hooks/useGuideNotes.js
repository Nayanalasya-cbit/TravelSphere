import { useRef, useState } from "react";
import api, { getErrorMessage } from "../api/client";
import { slugify } from "../utils/destinations";

const EMPTY = { packing: [], savedDishes: [] };

const readLocal = (key) => {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(key)) };
  } catch {
    return EMPTY;
  }
};

// The packing list and saved dishes: in the trip, or in this browser without one.
// Give the component using it a key per trip and place, so it starts fresh.
export function useGuideNotes(trip, place) {
  const key = `guide-notes:${slugify(place)}`;
  const [notes, setNotes] = useState(() =>
    trip
      ? { packing: trip.packing ?? [], savedDishes: trip.savedDishes ?? [] }
      : readLocal(key)
  );
  const [error, setError] = useState("");
  const lastSave = useRef(Promise.resolve());

  // changes: { packing } or { savedDishes }. Shown at once and saved in the background.
  const save = (changes) => {
    const next = { ...notes, ...changes };
    setNotes(next);
    setError("");

    if (!trip) {
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        setError("This browser doesn't allow saving. Choose a trip to save to.");
      }
      return;
    }

    // One after another, so quick clicks can't arrive in the wrong order.
    lastSave.current = lastSave.current
      .then(() => api.patch(`/api/trips/${trip._id}/guide`, changes))
      .catch((err) => setError(getErrorMessage(err, "Your last change was not saved.")));
  };

  return { ...notes, error, save };
}
