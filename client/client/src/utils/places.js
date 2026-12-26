import { useEffect, useState } from "react";

// About 5,000 cities (GeoNames, CC BY 4.0) plus well-known regions, loaded on first use.
// Searching in the browser is instant and sends nothing while the user types.
const MAX_SUGGESTIONS = 6;
const MIN_LETTERS = 2;

// "Kraków" and "krakow" should match.
const simplify = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

let loading;
const loadPlaces = () => {
  loading ??= import("../data/places.json").then(({ default: { names } }) =>
    names.map((label) => ({ label, key: simplify(label) }))
  );
  return loading;
};

export function usePlaces(isNeeded) {
  const [places, setPlaces] = useState([]);

  useEffect(() => {
    if (!isNeeded) return;
    // Without the list the fields still work, just without suggestions.
    loadPlaces().then(setPlaces, () => {});
  }, [isNeeded]);

  return places;
}

// The list starts with popular destinations, then goes by population,
// so its own order is already the best ranking.
export function searchPlaces(places, query) {
  const key = simplify(query.trim());
  if (key.length < MIN_LETTERS) return [];

  const starts = [];
  const contains = [];
  for (const place of places) {
    if (place.key.startsWith(key)) starts.push(place.label);
    else if (contains.length < MAX_SUGGESTIONS && place.key.includes(` ${key}`)) {
      contains.push(place.label);
    }
    if (starts.length === MAX_SUGGESTIONS) break;
  }

  return [...starts, ...contains].slice(0, MAX_SUGGESTIONS);
}

// "kerala" or "Kerala, India" -> "Kerala, India". undefined for anything else.
export function findPlace(places, text) {
  const key = simplify(text.trim());
  return places.find((place) => place.key === key || place.key.split(",")[0] === key)?.label;
}

// "Paris, France" -> "Paris"
export const cityOf = (place) => place.split(",")[0];

// Finds the place being typed: the whole text ("pa"), or what follows a word such as
// "to" or "in" ("Weekend in pa"). Returns { start, query } options, best first.
export function placeQueries(text) {
  const options = [{ start: 0, query: text }];
  const afterWord = /^.*\b(?:to|in|at|near|from|visit|visiting|around|explore)\s+(?=\S)/is.exec(text);
  if (afterWord) options.push({ start: afterWord[0].length, query: text.slice(afterWord[0].length) });
  return options;
}
