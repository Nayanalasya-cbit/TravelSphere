import {
  dayColor,
  dayCost,
  dayMinutes,
  dayTravel,
  formatDuration,
  formatMoney,
  travelMinutes,
} from "../utils/itinerary";
import "./Itinerary.css";

// Read-only plan: every day is a route line with its stops.
function ItineraryView({ itinerary, currency }) {
  return (
    <div className="days">
      {itinerary.days.map((day, dayIndex) => (
        <section key={dayIndex} className="day" style={{ "--day": dayColor(dayIndex) }}>
          <header className="day-header">
            <span className="day-badge">Day {dayIndex + 1}</span>
            <h3>{day.title}</h3>
          </header>

          {day.stops.length === 0 ? (
            <p className="muted">A free day, with nothing planned.</p>
          ) : (
            <>
              <p className="muted">
                {formatDuration(dayMinutes(day))} visiting
                {day.stops.length > 1 && `, ${formatDuration(dayTravel(day))} travel`}
                {`, ${formatMoney(dayCost(day), currency)}`}
              </p>

              <ol className="route">
                {day.stops.map((stop, stopIndex) => (
                  <li key={stopIndex}>
                    {stopIndex > 0 && (
                      <span className="leg">
                        {travelMinutes(day.stops[stopIndex - 1].location, stop.location)} min travel
                      </span>
                    )}
                    <strong>{stop.name}</strong>
                    <span className="stop-facts">
                      {formatDuration(stop.durationMinutes)},{" "}
                      {stop.estimatedCost ? formatMoney(stop.estimatedCost, currency) : "free"}
                    </span>
                    {stop.notes && <span className="stop-note">{stop.notes}</span>}
                    {!stop.location && (
                      <span className="stop-warning">Not confirmed on the map</span>
                    )}
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      ))}
    </div>
  );
}

export default ItineraryView;
