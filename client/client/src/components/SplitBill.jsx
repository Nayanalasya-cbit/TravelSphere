import { useEffect, useState } from "react";
import api from "../api/client";
import { formatExact } from "../utils/itinerary";
import { plural } from "../utils/planner";

const MAX_MEMBERS = 12; // keep in step with server/controllers/memberController.js

// Who shares the costs, and who pays whom to be even.
// onAdd resolves to true when the person was added.
function SplitBill({ tripId, currency, members, expenses, busy, onAdd, onRemove }) {
  const [name, setName] = useState("");
  const [bill, setBill] = useState(null); // the last answer, kept while a new one loads
  const [failed, setFailed] = useState(false);
  const canSplit = members.length > 1;

  // Recalculated on the server after every change to the people or the expenses.
  useEffect(() => {
    if (!canSplit) return undefined;
    let ignore = false;

    api
      .get(`/api/trips/${tripId}/balances`)
      .then((res) => {
        if (ignore) return;
        setBill(res.data);
        setFailed(false);
      })
      .catch(() => {
        if (!ignore) setFailed(true);
      });

    return () => {
      ignore = true;
    };
  }, [tripId, canSplit, members, expenses]);

  const nameOf = (id) => members.find(({ _id }) => _id === id)?.name;

  const addMember = async (e) => {
    e.preventDefault();
    if (await onAdd(name)) setName("");
  };

  return (
    <div className="split-bill">
      <h3>Split the costs</h3>

      {members.length > 0 && (
        <ul className="members">
          {members.map(({ _id, name: memberName }) => (
            <li key={_id}>
              {memberName}
              <button
                type="button"
                aria-label={`Remove ${memberName}`}
                onClick={() => onRemove(_id)}
                disabled={busy}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      {members.length < MAX_MEMBERS && (
        <form className="member-form" onSubmit={addMember}>
          <label className="field">
            {members.length === 0 ? "Who is travelling? Start with yourself" : "Add a person"}
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              required
            />
          </label>
          <button type="submit" className="button secondary" disabled={busy}>Add person</button>
        </form>
      )}
      {!canSplit && <p className="hint">With two or more people, you can split each expense.</p>}

      {canSplit && failed && (
        <p className="message error" role="alert">Could not work out who owes whom.</p>
      )}
      {canSplit && !failed && bill && (
        <div aria-live="polite">
          {bill.payments.length === 0 ? (
            <p>Nobody owes anything.</p>
          ) : (
            <ul className="payments">
              {bill.payments.map(({ from, to, amount }) => (
                <li key={`${from}-${to}`}>
                  <span>
                    <strong>{nameOf(from)}</strong> pays <strong>{nameOf(to)}</strong>
                  </span>
                  <strong>{formatExact(amount, currency)}</strong>
                </li>
              ))}
            </ul>
          )}
          {bill.notSplit > 0 && (
            <p className="hint">
              {plural(bill.notSplit, "expense")} not shared, so not counted here.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default SplitBill;
