import { lazy, Suspense } from "react";
import {
  CATEGORIES,
  EMPTY_STOP,
  MAX_STOPS_PER_DAY,
  dayCost,
  dayMinutes,
  dayTravel,
  formatDuration,
  formatMoney,
  hasLocations,
  totalCost,
  travelMinutes,
} from "../utils/itinerary";
import "./Itinerary.css";

const ItineraryMap = lazy(() => import("./ItineraryMap"));

// Edits a plan held by the parent. Nothing is saved until the trip form is submitted.
// Every input is controlled, so using the index as the key is safe here.
function ItineraryEditor({ itinerary, currency, budget, onChange, onRemove }) {
  const updateDay = (dayIndex, changes) =>
    onChange({
      ...itinerary,
      days: itinerary.days.map((day, i) => (i === dayIndex ? { ...day, ...changes } : day)),
    });

  const updateStop = (dayIndex, stopIndex, changes) =>
    updateDay(dayIndex, {
      stops: itinerary.days[dayIndex].stops.map((stop, i) =>
        i === stopIndex ? { ...stop, ...changes } : stop
      ),
    });

  const moveStop = (dayIndex, from, to) => {
    const stops = [...itinerary.days[dayIndex].stops];
    const [moved] = stops.splice(from, 1);
    stops.splice(to, 0, moved);
    updateDay(dayIndex, { stops });
  };

  const removeStop = (dayIndex, stopIndex) =>
    updateDay(dayIndex, {
      stops: itinerary.days[dayIndex].stops.filter((_, i) => i !== stopIndex),
    });

  const addStop = (dayIndex) =>
    updateDay(dayIndex, { stops: [...itinerary.days[dayIndex].stops, EMPTY_STOP] });

  const total = totalCost(itinerary);
  const isOverBudget = Number(budget) > 0 && total > Number(budget);

  return (
    <section className="itinerary-editor" aria-label="Itinerary">
      <div className="itinerary-header">
        <h3>Itinerary</h3>
        <button type="button" className="itinerary-remove" onClick={onRemove}>
          Remove itinerary
        </button>
      </div>

      <p className={isOverBudget ? "form-error" : "itinerary-total"}>
        Estimated activity cost: {formatMoney(total, currency)}
        {isOverBudget && ` (over your budget of ${formatMoney(budget, currency)})`}
      </p>
      <small>
        AI estimates for one traveller, without hotels or travel to the destination. Travel
        times between stops are rough estimates.
      </small>

      {hasLocations(itinerary) && (
        <Suspense fallback={<p>Loading map...</p>}>
          <ItineraryMap itinerary={itinerary} />
        </Suspense>
      )}

      {itinerary.days.map((day, dayIndex) => (
        <fieldset key={dayIndex} className="itinerary-day">
          <legend>
            Day {dayIndex + 1} · {formatDuration(dayMinutes(day))} visiting
            {day.stops.length > 1 && ` + ${formatDuration(dayTravel(day))} travel`} ·{" "}
            {formatMoney(dayCost(day), currency)}
          </legend>

          <input
            type="text"
            aria-label={`Day ${dayIndex + 1} title`}
            value={day.title}
            onChange={(e) => updateDay(dayIndex, { title: e.target.value })}
            maxLength={100}
            required
          />

          {day.stops.length === 0 && <p>No stops. This is a free day.</p>}

          {day.stops.map((stop, stopIndex) => {
            const label = `Day ${dayIndex + 1} stop ${stopIndex + 1}`;
            const setStop = (changes) => updateStop(dayIndex, stopIndex, changes);

            return (
              <div key={stopIndex} className="itinerary-stop">
                {stopIndex > 0 && (
                  <small className="travel-leg">
                    ~{travelMinutes(day.stops[stopIndex - 1].location, stop.location)} min travel
                  </small>
                )}

                <label className="stop-name">
                  Place
                  <input
                    type="text"
                    aria-label={`${label} name`}
                    value={stop.name}
                    // The old location belongs to the old name.
                    onChange={(e) => setStop({ name: e.target.value, location: null })}
                    maxLength={120}
                    required
                  />
                  {!stop.location && <small>Not confirmed on the map</small>}
                </label>

                <label>
                  Type
                  <select
                    aria-label={`${label} type`}
                    value={stop.category}
                    onChange={(e) => setStop({ category: e.target.value })}
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Minutes
                  <input
                    type="number"
                    aria-label={`${label} minutes`}
                    value={stop.durationMinutes}
                    onChange={(e) => setStop({ durationMinutes: e.target.value })}
                    min="5"
                    max="720"
                    step="1"
                    required
                  />
                </label>

                <label>
                  Cost ({currency})
                  <input
                    type="number"
                    aria-label={`${label} cost`}
                    value={stop.estimatedCost}
                    onChange={(e) => setStop({ estimatedCost: e.target.value })}
                    min="0"
                    step="any"
                    required
                  />
                </label>

                <label className="stop-notes">
                  Notes
                  <input
                    type="text"
                    aria-label={`${label} notes`}
                    value={stop.notes}
                    onChange={(e) => setStop({ notes: e.target.value })}
                    maxLength={200}
                  />
                </label>

                <div className="stop-actions">
                  <button
                    type="button"
                    aria-label={`Move ${label} up`}
                    onClick={() => moveStop(dayIndex, stopIndex, stopIndex - 1)}
                    disabled={stopIndex === 0}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${label} down`}
                    onClick={() => moveStop(dayIndex, stopIndex, stopIndex + 1)}
                    disabled={stopIndex === day.stops.length - 1}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="itinerary-remove"
                    aria-label={`Remove ${label}`}
                    onClick={() => removeStop(dayIndex, stopIndex)}
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => addStop(dayIndex)}
            disabled={day.stops.length >= MAX_STOPS_PER_DAY}
          >
            Add stop
          </button>
        </fieldset>
      ))}
    </section>
  );
}

export default ItineraryEditor;
