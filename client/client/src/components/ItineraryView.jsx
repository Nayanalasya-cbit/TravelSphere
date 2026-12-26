import { lazy, Suspense, useState } from "react";
import {
  dayTravel,
  formatDuration,
  formatMoney,
  hasLocations,
  totalCost,
  travelMinutes,
} from "../utils/itinerary";
import "./Itinerary.css";

const ItineraryMap = lazy(() => import("./ItineraryMap"));

// Read-only plan shown on a trip card.
function ItineraryView({ itinerary, currency }) {
  // The map needs a visible container, so create it only when opened.
  const [isOpen, setIsOpen] = useState(false);

  return (
    <details className="itinerary-view" onToggle={(e) => setIsOpen(e.currentTarget.open)}>
      <summary>
        View {itinerary.days.length}-day itinerary (about{" "}
        {formatMoney(totalCost(itinerary), currency)})
      </summary>

      {isOpen && hasLocations(itinerary) && (
        <Suspense fallback={<p>Loading map...</p>}>
          <ItineraryMap itinerary={itinerary} />
        </Suspense>
      )}

      {itinerary.days.map((day, dayIndex) => (
        <div key={dayIndex}>
          <h4>
            Day {dayIndex + 1}: {day.title}
          </h4>

          {day.stops.length > 1 && (
            <small>About {formatDuration(dayTravel(day))} of travel between stops</small>
          )}

          {day.stops.length === 0 && <p>Free day</p>}

          <ol>
            {day.stops.map((stop, stopIndex) => (
              <li key={stopIndex}>
                {stopIndex > 0 && (
                  <small className="travel-leg">
                    ~{travelMinutes(day.stops[stopIndex - 1].location, stop.location)} min travel
                  </small>
                )}
                <strong>{stop.name}</strong>
                {!stop.location && <small> (not confirmed on map)</small>}
                <br />
                {formatDuration(stop.durationMinutes)} ·{" "}
                {stop.estimatedCost ? formatMoney(stop.estimatedCost, currency) : "Free"}
                {stop.notes && (
                  <>
                    <br />
                    <small>{stop.notes}</small>
                  </>
                )}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </details>
  );
}

export default ItineraryView;
