import { describeCut, findShorterStay, findTrims } from "../utils/budgetTrim";
import { formatMoney } from "../utils/itinerary";

// Shown while the chosen places cost more than the budget, with ways to fix it.
function BudgetTrim({ summary, budget, travellers, onRemove, onChangeStay }) {
  const over = -summary.budgetLeft;
  const trims = findTrims(summary, travellers);
  const shorter = findShorterStay(summary, travellers);
  const newTotal = (total) => `New total: ${formatMoney(total)} / ${formatMoney(budget)}`;

  return (
    <section id="budget-trim" className="budget-trim" aria-labelledby="trim-title">
      <h2 id="trim-title" role="status">
        You&apos;re {formatMoney(over)} over your {formatMoney(budget)} budget
      </h2>

      {trims.length > 0 && (
        <ul>
          {trims.map(({ ids, names, saves, newTotal: total, fits, reason }) => {
            const list = new Intl.ListFormat("en").format(names);
            return (
              <li key={ids.join()}>
                <div>
                  <p>
                    <strong>Remove {list}</strong>, saves {formatMoney(saves)}
                  </p>
                  <p className="muted">
                    {newTotal(total)}
                    {reason && `. ${reason}.`}
                  </p>
                </div>
                <button
                  type="button"
                  className={fits ? "button" : "button secondary"}
                  aria-label={`Remove ${list}${fits ? " and fit budget" : ""}`}
                  onClick={() => onRemove(ids)}
                >
                  {fits ? "Remove & fit budget" : "Remove"}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <p>
        To keep every place, raise your budget by {formatMoney(over)}
        {shorter && ` or stay ${describeCut(shorter)}`}.{" "}
        {shorter && (
          <button type="button" className="text-button" onClick={() => onChangeStay(shorter.days)}>
            Stay {describeCut(shorter)}
          </button>
        )}
      </p>
    </section>
  );
}

export default BudgetTrim;
