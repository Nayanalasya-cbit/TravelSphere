import LoadState from "./LoadState";
import { useSharedData } from "../hooks/useSharedData";
import { cityOf } from "../utils/places";
import { MONTHS, describeMonths } from "../utils/planner";
import "./Weather.css";

// Usual weather for every month, with the best ones marked.
function Weather({ place, month }) {
  const state = useSharedData(`/api/weather/${encodeURIComponent(place)}`);
  const { data } = state;
  if (!data) return <LoadState state={state} loadingText="Looking up the weather..." />;

  return (
    <div className="weather">
      <p>
        Best time to visit {cityOf(place)}: <strong>{describeMonths(data.bestMonths)}</strong>
      </p>
      <ul>
        {data.months.map((item) => {
          const isBest = data.bestMonths.includes(item.month);
          const name = MONTHS[item.month - 1];

          return (
            <li
              key={item.month}
              className={isBest ? "best" : undefined}
              aria-current={item.month === month || undefined}
            >
              <strong>
                <abbr title={name}>{name.slice(0, 3)}</abbr>
                {isBest && <span className="visually-hidden"> (good time to visit)</span>}
              </strong>
              <span>
                {item.high}° <small>/ {item.low}°</small>
              </span>
              <small>{item.rainyDays} rainy</small>
            </li>
          );
        })}
      </ul>
      <p className="hint">
        Usual day and night temperatures in °C and rainy days per month, over the last 5 years.
        In a large region, hills are cooler than this. Weather data by{" "}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo.com</a>.
      </p>
    </div>
  );
}

export default Weather;
