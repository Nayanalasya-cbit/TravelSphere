import { useEffect, useState } from "react";
import SplitBill from "./SplitBill";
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

function TripSpending({ tripId, budget, currency, initialMembers }) {
  const [members, setMembers] = useState(initialMembers);
  const [payer, setPayer] = useState(null); // null = the first person, "" = not shared
  const [notSharing, setNotSharing] = useState([]); // so new people share by default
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
      return true;
    } catch (err) {
      setError(getErrorMessage(err, fallback));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const canSplit = members.length > 1;
  const paidBy = canSplit ? (payer ?? members[0]._id) : "";
  const sharing = members.filter(({ _id }) => !notSharing.includes(_id));

  const addExpense = (e) => {
    e.preventDefault();
    if (paidBy && sharing.length === 0) {
      setError("Choose at least one person who shares this.");
      return;
    }

    run(
      () =>
        api.post(url, {
          ...form,
          amount: Number(form.amount),
          ...(paidBy && { paidBy, splitBetween: sharing.map(({ _id }) => _id) }),
        }),
      (res) => {
        setExpenses((current) => [...current, res.data]);
        setForm((current) => ({ ...EMPTY_FORM, category: current.category }));
        setPayer((current) => current || null); // "Don't split" is for one expense only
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

  const addMember = (name) =>
    run(
      () => api.post(`/api/trips/${tripId}/members`, { name }),
      (res) => setMembers((current) => [...current, res.data]),
      "Could not add this person."
    );

  const removeMember = (id) =>
    run(
      () => api.delete(`/api/trips/${tripId}/members/${id}`),
      () => {
        setMembers((current) => current.filter(({ _id }) => _id !== id));
        setPayer((current) => (current === id ? null : current));
      },
      "Could not remove this person."
    );

  const toggleSharing = (id) =>
    setNotSharing((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );

  // "Asha paid, shared by 3"
  const describeSplit = (expense) => {
    const name = members.find(({ _id }) => _id === expense.paidBy)?.name;
    return name ? `, ${name} paid, shared by ${expense.splitBetween.length}` : "";
  };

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

            {canSplit && (
              <div className="expense-split">
                <label className="field">
                  Paid by
                  <select value={paidBy} onChange={(e) => setPayer(e.target.value)}>
                    {members.map(({ _id, name }) => (
                      <option key={_id} value={_id}>{name}</option>
                    ))}
                    <option value="">Don&apos;t split this</option>
                  </select>
                </label>
                {paidBy && (
                  <fieldset>
                    <legend>Shared by</legend>
                    {members.map(({ _id, name }) => (
                      <label key={_id}>
                        <input
                          type="checkbox"
                          checked={!notSharing.includes(_id)}
                          onChange={() => toggleSharing(_id)}
                        />
                        {name}
                      </label>
                    ))}
                  </fieldset>
                )}
              </div>
            )}
          </form>

          {expenses?.length > 0 && (
            <ul className="expenses">
              {expenses.toReversed().map((expense) => (
                <li key={expense._id}>
                  <span>
                    {expense.title}
                    <small>
                      {CATEGORIES.find(({ key }) => key === expense.category)?.label}
                      {describeSplit(expense)}
                    </small>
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

          {expenses && (
            <SplitBill
              tripId={tripId}
              currency={currency}
              members={members}
              expenses={expenses}
              busy={busy}
              onAdd={addMember}
              onRemove={removeMember}
            />
          )}
        </>
      )}
    </section>
  );
}

export default TripSpending;
