import {
  CATEGORIES,
  EMPTY_STOP,
  MAX_STOPS_PER_DAY,
  dayColor,
  dayMinutes,
  daySchedule,
  dayTravel,
  formatDuration,
  formatMoney,
  formatTime,
  travelMinutes,
} from "../utils/itinerary";
import "./Itinerary.css";

// Edits a plan held by the parent. Nothing is saved until the trip is saved.
// openStop is { dayIndex, stopIndex } or null: only one stop shows its fields at a time.
// Every input is controlled, so using the index as the key is safe here.
function ItineraryEditor({ itinerary, currency, openStop, onOpenStop, onChange }) {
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
    onOpenStop(null);
  };

  const removeStop = (dayIndex, stopIndex) => {
    updateDay(dayIndex, {
      stops: itinerary.days[dayIndex].stops.filter((_, i) => i !== stopIndex),
    });
    onOpenStop(null);
  };

  const addStop = (dayIndex) => {
    const { stops } = itinerary.days[dayIndex];
    updateDay(dayIndex, { stops: [...stops, EMPTY_STOP] });
    onOpenStop({ dayIndex, stopIndex: stops.length });
  };

  const schedules = itinerary.days.map(daySchedule);

  return (
    <div className="days">
      {itinerary.days.map((day, dayIndex) => (
        <section key={dayIndex} className="day" style={{ "--day": dayColor(dayIndex) }}>
          <header className="day-header">
            <span className="day-badge">Day {dayIndex + 1}</span>
            <span className="field day-title">
              <input
                type="text"
                aria-label={`Day ${dayIndex + 1} title`}
                value={day.title}
                onChange={(e) => updateDay(dayIndex, { title: e.target.value })}
                maxLength={100}
              />
            </span>
          </header>

          <p className="muted">
            {day.stops.length === 0
              ? "A free day, with nothing planned."
              : `${formatDuration(dayMinutes(day))} visiting`}
            {day.stops.length > 1 && `, ${formatDuration(dayTravel(day))} travel`}
          </p>

          <ol className="route">
            {day.stops.map((stop, stopIndex) => {
              const label = `Day ${dayIndex + 1} stop ${stopIndex + 1}`;
              const { start, part, isNewPart } = schedules[dayIndex].stops[stopIndex];
              const setStop = (changes) => updateStop(dayIndex, stopIndex, changes);
              const isOpen =
                openStop?.dayIndex === dayIndex && openStop?.stopIndex === stopIndex;

              return (
                <li key={stopIndex}>
                  {isNewPart && <span className="day-part">{part}</span>}
                  {stopIndex > 0 && (
                    <span className="leg">
                      {travelMinutes(day.stops[stopIndex - 1].location, stop.location)} min travel
                    </span>
                  )}

                  <div className="stop-row">
                    <div>
                      <strong>{stop.name || "New stop"}</strong>
                      <span className="stop-facts">
                        {formatTime(start)}, {formatDuration(Number(stop.durationMinutes))},{" "}
                        {Number(stop.estimatedCost)
                          ? formatMoney(Number(stop.estimatedCost), currency)
                          : "free"}
                      </span>
                      {!stop.location && (
                        <span className="stop-warning">Not confirmed on the map</span>
                      )}
                    </div>

                    <div className="stop-actions">
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Move ${label} up`}
                        onClick={() => moveStop(dayIndex, stopIndex, stopIndex - 1)}
                        disabled={stopIndex === 0}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Move ${label} down`}
                        onClick={() => moveStop(dayIndex, stopIndex, stopIndex + 1)}
                        disabled={stopIndex === day.stops.length - 1}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="text-button"
                        aria-label={`${isOpen ? "Close" : "Edit"} ${label}`}
                        aria-expanded={isOpen}
                        onClick={() => onOpenStop(isOpen ? null : { dayIndex, stopIndex })}
                      >
                        {isOpen ? "Close" : "Edit"}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="stop-fields">
                      <label className="field stop-wide">
                        Place
                        <input
                          type="text"
                          aria-label={`${label} name`}
                          value={stop.name}
                          // The old location and visit belong to the old name.
                          onChange={(e) =>
                            setStop({ name: e.target.value, location: null, visited: false })
                          }
                          maxLength={120}
                          autoFocus
                        />
                      </label>

                      <label className="field">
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

                      <label className="field">
                        Minutes
                        <input
                          type="number"
                          aria-label={`${label} minutes`}
                          value={stop.durationMinutes}
                          onChange={(e) => setStop({ durationMinutes: e.target.value })}
                          step="any"
                        />
                      </label>

                      <label className="field">
                        Cost ({currency})
                        <input
                          type="number"
                          aria-label={`${label} cost`}
                          value={stop.estimatedCost}
                          onChange={(e) => setStop({ estimatedCost: e.target.value })}
                          step="any"
                        />
                      </label>

                      <label className="field stop-wide">
                        Notes
                        <input
                          type="text"
                          aria-label={`${label} notes`}
                          value={stop.notes}
                          onChange={(e) => setStop({ notes: e.target.value })}
                          maxLength={200}
                        />
                      </label>

                      <button
                        type="button"
                        className="text-button danger"
                        aria-label={`Remove ${label}`}
                        onClick={() => removeStop(dayIndex, stopIndex)}
                      >
                        Remove this stop
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          {schedules[dayIndex].isTooLong && (
            <p className="stop-warning">This day would end after 10 PM. Move or shorten a stop.</p>
          )}

          <button
            type="button"
            className="text-button"
            aria-label={`Add a stop to day ${dayIndex + 1}`}
            onClick={() => addStop(dayIndex)}
            disabled={day.stops.length >= MAX_STOPS_PER_DAY}
          >
            Add a stop
          </button>
        </section>
      ))}
    </div>
  );
}

export default ItineraryEditor;
