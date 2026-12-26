import { travelMinutes } from "./itinerary";
import { plural } from "./planner";

const MAX_SUGGESTIONS = 3;
const FAR_MINUTES = 180; // a stop this far from every other one is worth questioning

const costOf = ({ place, days }, travellers) => place.avgDailyCost * days * travellers;

const isFarAway = (item, chosen) => {
  const others = chosen.filter((other) => other !== item && other.place.location);
  if (!item.place.location || others.length < 2) return false;

  return others.every(
    ({ place }) => travelMinutes(item.place.location, place.location) > FAR_MINUTES
  );
};

// Why this place is a good one to drop, best reason first.
const findReasons = (item, chosen) => {
  const reasons = [];
  if (isFarAway(item, chosen)) reasons.push("Far from your other places");

  const similar = chosen.find(
    (other) =>
      other !== item &&
      other.place.category === item.place.category &&
      other.place.avgDailyCost < item.place.avgDailyCost
  );
  if (similar) reasons.push(`Similar to ${similar.place.name}, which costs less`);

  return reasons;
};

// Ways to get back under the budget, for a selection that is over it.
// chosen, totalCost and budgetLeft come from summarizeSelection().
// -> [{ ids, names, saves, newTotal, fits, reason }]
export function findTrims({ chosen, totalCost, budgetLeft }, travellers) {
  if (chosen.length < 2) return []; // removing the only place leaves no trip

  const over = -budgetLeft;
  const options = chosen
    .map((item) => {
      const saves = costOf(item, travellers);
      return { item, saves, fits: saves >= over, reasons: findReasons(item, chosen) };
    })
    .toSorted(
      (a, b) => b.fits - a.fits || b.reasons.length - a.reasons.length || b.saves - a.saves
    );

  const toTrim = (list) => {
    const saves = list.reduce((sum, option) => sum + option.saves, 0);
    return {
      ids: list.map(({ item }) => item.place.id),
      names: list.map(({ item }) => item.place.name),
      saves,
      newTotal: totalCost - saves,
      fits: saves >= over,
      reason: list.length === 1 ? (list[0].reasons[0] ?? "") : "",
    };
  };

  const single = options.map((option) => toTrim([option]));
  if (options[0].fits) return single.filter(({ fits }) => fits).slice(0, MAX_SUGGESTIONS);

  // No single place is enough, so add places until it fits, but keep at least one.
  const several = [];
  for (const option of options.slice(0, -1)) {
    several.push(option);
    if (toTrim(several).fits) return [toTrim(several), ...single.slice(0, MAX_SUGGESTIONS - 1)];
  }
  return single.slice(0, MAX_SUGGESTIONS);
}

// Keeps every place, but stays fewer days: always takes a day from the most expensive place.
// -> { daysCut, days: { [placeId]: days }, newTotal }, or null when one day each is still too much
export function findShorterStay({ chosen, totalCost, budgetLeft }, travellers) {
  const days = Object.fromEntries(chosen.map((item) => [item.place.id, item.days]));
  const byCost = chosen.toSorted((a, b) => b.place.avgDailyCost - a.place.avgDailyCost);
  let left = budgetLeft;
  let daysCut = 0;

  while (left < 0) {
    const longest = byCost.find(({ place }) => days[place.id] > 1);
    if (!longest) return null;
    days[longest.place.id] -= 1;
    left += longest.place.avgDailyCost * travellers;
    daysCut += 1;
  }
  return { daysCut, days, newTotal: totalCost - (left - budgetLeft) };
}

// "Palolem, Baga and 2 more"
export const listNames = (names, limit = 3) =>
  names.length > limit
    ? `${names.slice(0, limit - 1).join(", ")} and ${names.length - limit + 1} more`
    : new Intl.ListFormat("en").format(names);

export const describeCut = ({ daysCut }) => `${plural(daysCut, "day")} fewer`;
