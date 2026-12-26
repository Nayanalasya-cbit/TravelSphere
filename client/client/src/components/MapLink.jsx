import Icon from "./Icon";

// Small pin that opens Google Maps in a new tab.
function MapLink({ href, label }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="map-link"
      aria-label={label}
      title={label}
    >
      <Icon name="pin" />
    </a>
  );
}

export default MapLink;
