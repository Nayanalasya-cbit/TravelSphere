import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/client";
import { formatMoney } from "../utils/itinerary";
import "./TripSpending.css";

// Keep the keys in step with server/utils/constants.js
const CATEGORIES = [
  { key: "transport", label: "Transport" },
  { key: "stay", label: "Stay" },
  { key: "food", label: "Food" },
  { key: "activities", label: "Activities" },
  { key: "shopping", label: "Shopping" },
  { key: "other", label: "Other" },
];
const EMPTY_FORM = { title: "", amount: "", category: "food" };

function TripSpending({ tripId, budget, currency }) {
  const [expenses, setExpenses] = useState(null); // null while loading
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const url = `/api/trips/${tripId}/expenses`;

  useEffect(() => {
    let ignore = false;

    api
      .get(`/api/trips/${tripId}/expenses`)
      .then((res) => {
        if (!ignore) setExpenses(res.data);
      })
      .catch((err) => {
        if (!ignore) setError(getErrorMessage(err, "Could not load your spending."));
      });

    return () => {
      ignore = true;
    };
  }, [tripId]);

  const run = async (request, onDone, fallback) => {
    setError("");
    setBusy(true);
    try {
      onDone(await request());
    } catch (err) {
      setError(getErrorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const addExpense = (e) => {
    e.preventDefault();
    run(
      () => api.post(url, { ...form, amount: Number(form.amount) }),
      (res) => {
        setExpenses((current) => [...current, res.data]);
        setForm((current) => ({ ...EMPTY_FORM, category: current.category }));
      },
      "Could not add this."
    );
  };

  const deleteExpense = (id) =>
    run(
      () => api.delete(`${url}/${id}`),
      () => setExpenses((current) => current.filter((expense) => expense._id !== id)),
      "Could not delete this."
    );

  const updateField = (e) => {
    const { name, value } = e.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const money = (amount) => formatMoney(amount, currency);
  const spent = (expenses ?? []).reduce((sum, { amount }) => sum + amount, 0);
  const left = budget == null ? null : budget - spent;
  const totals = CATEGORIES.map(({ key, label }) => ({
    label,
    total: (expenses ?? [])
      .filter(({ category }) => category === key)
      .reduce((sum, { amount }) => sum + amount, 0),
  })).filter(({ total }) => total > 0);

  return (
    <section className="spending" aria-labelledby="spending-title">
      <h2 id="spending-title">Spending</h2>
      {error && <p className="message error" role="alert">{error}</p>}

      {/* Shown while loading too, so the page doesn't jump when the numbers arrive. */}
      {(expenses || !error) && (
        <>
          <div className="spending-total" aria-live="polite">
            {expenses ? (
              <p>
                <strong>{money(spent)}</strong> spent
                {left !== null &&
                  (left >= 0 ? `, ${money(left)} left` : `, ${money(-left)} over budget`)}
              </p>
            ) : (
              <p>
                <strong>Loading...</strong>
              </p>
            )}
            {budget > 0 && (
              <progress
                className={left < 0 ? "over" : undefined}
                value={Math.min(spent, budget)}
                max={budget}
                aria-label="Part of the budget spent"
              />
            )}
            {totals.length > 0 && (
              <p className="muted">
                {totals.map(({ label, total }) => `${label} ${money(total)}`).join(", ")}
              </p>
            )}
          </div>

          <form className="expense-form" onSubmit={addExpense}>
            <label className="field expense-title">
              What for?
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={updateField}
                maxLength={80}
                required
              />
            </label>
            <label className="field">
              Amount ({currency})
              <input
                type="number"
                name="amount"
                value={form.amount}
                onChange={updateField}
                min="0.01"
                step="any"
                required
              />
            </label>
            <label className="field">
              Type
              <select name="category" value={form.category} onChange={updateField}>
                {CATEGORIES.map(({ key, label }) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="button" disabled={busy || !expenses}>Add</button>
          </form>

          {expenses?.length > 0 && (
            <ul className="expenses">
              {expenses.toReversed().map((expense) => (
                <li key={expense._id}>
                  <span>
                    {expense.title}
                    <small>{CATEGORIES.find(({ key }) => key === expense.category)?.label}</small>
                  </span>
                  <strong>{money(expense.amount)}</strong>
                  <button
                    type="button"
                    className="text-button danger"
                    aria-label={`Delete ${expense.title}`}
                    onClick={() => deleteExpense(expense._id)}
                    disabled={busy}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

export default TripSpending;
