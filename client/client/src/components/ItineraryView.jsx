import {
  dayColor,
  dayCost,
  dayMinutes,
  daySchedule,
  dayTravel,
  formatDuration,
  formatMoney,
  formatTime,
  travelMinutes,
} from "../utils/itinerary";
import MapLink from "./MapLink";
import { buildGoogleMapsUrl, buildRouteParts } from "../utils/maps";
import "./Itinerary.css";

// Read-only plan: every day is a route line with its stops.
function ItineraryView({ itinerary, currency, destination }) {
  const schedules = itinerary.days.map(daySchedule);

  return (
    <div className="days">
      {itinerary.days.map((day, dayIndex) => (
        <section key={dayIndex} className="day" style={{ "--day": dayColor(dayIndex) }}>
          <header className="day-header">
            <span className="day-badge">Day {dayIndex + 1}</span>
            <h3>{day.title}</h3>
            {day.stops.length > 0 &&
              buildRouteParts(day.stops, destination).map(({ url }, part, parts) => (
                <MapLink
                  key={url}
                  href={url}
                  label={`Day ${dayIndex + 1} in Google Maps${parts.length > 1 ? `, part ${part + 1}` : ""}`}
                />
              ))}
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
                    {schedules[dayIndex].stops[stopIndex].isNewPart && (
                      <span className="day-part">{schedules[dayIndex].stops[stopIndex].part}</span>
                    )}
                    {stopIndex > 0 && (
                      <span className="leg">
                        {travelMinutes(day.stops[stopIndex - 1].location, stop.location)} min travel
                      </span>
                    )}
                    <strong>
                      {stop.name}
                      {stop.visited && <span className="visited-mark"> Visited</span>}
                      <MapLink
                        href={buildGoogleMapsUrl([stop], destination)}
                        label={`${stop.name} in Google Maps`}
                      />
                    </strong>
                    <span className="stop-facts">
                      {formatTime(schedules[dayIndex].stops[stopIndex].start)},{" "}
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
              {schedules[dayIndex].isTooLong && (
                <p className="stop-warning">This day would end after 10 PM.</p>
              )}
            </>
          )}
        </section>
      ))}
    </div>
  );
}

export default ItineraryView;
