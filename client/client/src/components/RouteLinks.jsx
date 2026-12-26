import { buildRouteParts } from "../utils/maps";

// Opens every stop of the trip in Google Maps, in visiting order.
function RouteLinks({ itinerary, destination }) {
  const stops = itinerary?.days.flatMap((day) => day.stops) ?? [];
  const parts = buildRouteParts(stops, destination);

  if (parts.length === 1) {
    return (
      <a href={parts[0].url} target="_blank" rel="noreferrer" className="button secondary">
        Open in Google Maps
      </a>
    );
  }

  return (
    <details className="route-parts">
      <summary className="button secondary">Open in Google Maps</summary>
      <div>
        <p className="hint">Google Maps limits the stops per route, so this trip is split.</p>
        {parts.map(({ url, from, to }, index) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">
            Route part {index + 1}
            <small>
              {from} to {to}
            </small>
          </a>
        ))}
      </div>
    </details>
  );
}

export default RouteLinks;
