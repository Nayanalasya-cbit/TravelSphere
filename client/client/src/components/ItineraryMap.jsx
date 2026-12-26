import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { dayColor } from "../utils/itinerary";

const TILE_URL =
  import.meta.env.VITE_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

// Plain text node, so a place name can never be read as HTML.
const label = (text) => {
  const element = document.createElement("span");
  element.textContent = text;
  return element;
};

// Numbered stops, one colour per day. Load it with React.lazy: Leaflet is large.
function ItineraryMap({ itinerary }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    const map = L.map(containerRef.current, { scrollWheelZoom: false });
    L.tileLayer(TILE_URL, {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);

    return () => map.remove();
  }, []);

  useEffect(() => {
    const layer = layerRef.current;
    const allPoints = [];
    layer.clearLayers();

    itinerary.days.forEach((day, dayIndex) => {
      const color = dayColor(dayIndex);
      const points = [];

      day.stops.forEach((stop, stopIndex) => {
        if (!stop.location) return;

        const point = [stop.location.lat, stop.location.lon];
        points.push(point);

        const icon = L.divIcon({
          className: "map-stop",
          html: `<span style="background:${color}">${stopIndex + 1}</span>`,
          iconSize: [26, 26],
        });
        const text = `Day ${dayIndex + 1}, stop ${stopIndex + 1}: ${stop.name}`;
        L.marker(point, { icon, alt: text }).bindPopup(label(text)).addTo(layer);
      });

      L.polyline(points, { color, weight: 3, opacity: 0.7 }).addTo(layer);
      allPoints.push(...points);
    });

    if (allPoints.length > 0) {
      mapRef.current.fitBounds(allPoints, { padding: [30, 30], maxZoom: 14, animate: false });
    }
  }, [itinerary]);

  return (
    <>
      <div ref={containerRef} className="itinerary-map" />
      <small>Lines show the visiting order, not real roads.</small>
    </>
  );
}

export default ItineraryMap;
