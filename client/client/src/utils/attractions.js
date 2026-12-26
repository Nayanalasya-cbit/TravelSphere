// A Map has no inherited keys, so a destination such as "constructor" is safe.
const ATTRACTIONS = new Map([
  ["goa", ["Baga Beach", "Calangute Beach", "Fort Aguada"]],
  ["hyderabad", ["Charminar", "Golconda Fort", "Ramoji Film City"]],
  ["delhi", ["India Gate", "Red Fort", "Qutub Minar"]],
]);

export function getAttractions(destination) {
  return ATTRACTIONS.get(String(destination ?? "").trim().toLowerCase()) ?? [];
}
