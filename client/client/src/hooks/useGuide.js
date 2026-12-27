import { useEffect } from "react";
import { useSharedData } from "./useSharedData";
import { slugify } from "../utils/destinations";

const keyOf = (place, month) => `guide:${slugify(place)}|${month || "any"}`;

const readCopy = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};

// The guide for a place and month. Every guide that was opened is also kept in this
// browser, and shown with its date when the server can't be reached.
// Returns { guide, savedAt, error, isLoading, retry }.
export function useGuide(place, month) {
  const { data, error, isLoading, retry } = useSharedData(place && "/api/guides", {
    destination: place,
    ...(month && { month: Number(month) }),
  });
  const key = keyOf(place, month);

  useEffect(() => {
    if (!data) return;
    try {
      localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), guide: data }));
    } catch {
      // Storage can be full or blocked. The page still works.
    }
  }, [key, data]);

  const copy = error ? readCopy(key) : null;
  return { guide: data ?? copy?.guide, savedAt: copy?.savedAt, error, isLoading, retry };
}
