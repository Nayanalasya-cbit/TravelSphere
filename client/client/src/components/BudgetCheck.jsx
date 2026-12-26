import { checkBudget } from "../utils/destinations";
import { formatMoney } from "../utils/itinerary";
import { plural } from "../utils/planner";

const LONGEST_TRIP = 30;

const describe = (check, { budget, days, place }) => {
  const length = plural(days, "day");

  if (check.status === "comfortable") {
    return { tone: "", text: `Your budget covers ${length} in ${place}.` };
  }
  if (check.status === "tight") {
    return {
      tone: "warning",
      text: `Tight: ${length} in ${place} usually costs about ${formatMoney(check.missing)} more. Cheaper places there still fit.`,
    };
  }
  return {
    tone: "error",
    text: check.maxCheapDays
      ? `${formatMoney(budget)} is too low for ${length} in ${place}. It covers about ${plural(check.maxCheapDays, "day")} in the cheapest places.`
      : `${formatMoney(budget)} doesn't cover even one day in ${place}.`,
  };
};

// Updates on every key press, because the prices are already loaded.
// places: null until the destination is known.
function BudgetCheck({ place, places, budget, days, currency, travellers, onChangeTravellers }) {
  const isRupees = currency === "INR";
  const check = places && budget > 0 && isRupees
    ? checkBudget(places, { budget, days: days || null, travellers: travellers || 1 })
    : null;
  const verdict = check?.status && describe(check, { budget, days, place });
  const lasts = check && (check.maxDays || check.maxCheapDays);

  return (
    <div className="budget-check">
      <dl>
        <div>
          <dt>You can spend</dt>
          <dd>{budget > 0 && days > 0 ? `${formatMoney(budget / days, currency)} a day` : "..."}</dd>
        </div>
        <div>
          <dt>A usual day there</dt>
          <dd>{check ? formatMoney(check.typicalDay) : "..."}</dd>
        </div>
        <div>
          <dt>Your money lasts</dt>
          <dd>
            {check && lasts >= LONGEST_TRIP && `${LONGEST_TRIP}+ days`}
            {check && lasts < LONGEST_TRIP && (lasts ? plural(lasts, "day") : "Under a day")}
            {!check && "..."}
          </dd>
        </div>
        <label className="field">
          Travellers
          <input
            type="number"
            min="1"
            max="20"
            value={travellers}
            onChange={(e) => onChangeTravellers(e.target.value)}
          />
        </label>
      </dl>

      {verdict && (
        <p className={`message ${verdict.tone}`} role="status">{verdict.text}</p>
      )}
      <p className="hint">
        {isRupees
          ? "Rough estimate with a simple room, without the journey there. "
          : `This quick check only works in INR, not ${currency}. `}
        <a href="/explore?mode=both" target="_blank" rel="noreferrer">
          Check the full cost in a new tab
        </a>
      </p>
    </div>
  );
}

export default BudgetCheck;
