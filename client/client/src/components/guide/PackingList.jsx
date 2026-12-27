import { useState } from "react";

const MAX_ITEMS = 40;

// Starts with the guide's list. From the first change on, the user's own list is kept.
function PackingList({ guide, notes }) {
  const [text, setText] = useState("");
  const suggested = guide.packing.map((item) => ({ text: item.text, packed: false }));
  const items = notes.packing.length > 0 ? notes.packing : suggested;
  const packedCount = items.filter(({ packed }) => packed).length;

  const change = (index, changes) =>
    notes.save({
      packing: items.map((item, i) => (i === index ? { ...item, ...changes } : item)),
    });

  const addItem = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    notes.save({ packing: [...items, { text: text.trim(), packed: false }] });
    setText("");
  };

  return (
    <>
      <p aria-live="polite">
        <strong>{packedCount} of {items.length}</strong> packed
      </p>
      <ul className="checklist">
        {items.map((item, index) => (
          <li key={`${index}-${item.text}`}>
            <label>
              <input
                type="checkbox"
                checked={item.packed}
                onChange={() => change(index, { packed: !item.packed })}
              />
              <span>{item.text}</span>
            </label>
            <button
              type="button"
              className="text-button danger"
              aria-label={`Remove ${item.text}`}
              onClick={() => notes.save({ packing: items.filter((_, i) => i !== index) })}
              disabled={items.length === 1}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      {items.length < MAX_ITEMS && (
        <form className="add-item" onSubmit={addItem}>
          <label className="field">
            Add your own
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={120}
            />
          </label>
          <button type="submit" className="button secondary">Add</button>
        </form>
      )}
      {notes.packing.length > 0 && (
        <button type="button" className="text-button" onClick={() => notes.save({ packing: [] })}>
          Start again with this guide&apos;s list
        </button>
      )}
    </>
  );
}

export default PackingList;
