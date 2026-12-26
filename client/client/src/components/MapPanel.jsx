import { lazy, Suspense } from "react";
import { hasLocations } from "../utils/itinerary";

const ItineraryMap = lazy(() => import("./ItineraryMap"));

function MapPanel({ itinerary }) {
  if (!hasLocations(itinerary)) return null;

  return (
    <aside className="map-panel" aria-label="Map of the plan">
      <div className="map-frame">
        <Suspense fallback={<p className="muted">Loading map...</p>}>
          <ItineraryMap itinerary={itinerary} />
        </Suspense>
      </div>
      <p className="hint">Lines show the visiting order, not real roads.</p>
    </aside>
  );
}

export default MapPanel;
