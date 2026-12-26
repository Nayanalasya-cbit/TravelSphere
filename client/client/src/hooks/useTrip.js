import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/client";

// Loads one trip. Returns { trip, error }, both empty while loading.
export function useTrip(id) {
  const [result, setResult] = useState({});

  useEffect(() => {
    let ignore = false;

    api
      .get(`/api/trips/${id}`)
      .then((res) => {
        if (!ignore) setResult({ id, trip: res.data });
      })
      .catch((err) => {
        if (!ignore) setResult({ id, error: getErrorMessage(err, "Could not load this trip.") });
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  // Never show the previous trip while another one is loading.
  return result.id === id ? result : {};
}
