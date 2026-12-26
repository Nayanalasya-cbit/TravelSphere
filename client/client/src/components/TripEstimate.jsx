import { Link } from "react-router-dom";
import { formatMoney } from "../utils/itinerary";
import { destinationPath } from "../utils/destinations";
import { cityOf } from "../utils/places";
import {
  COST_LABELS,
  LEVELS,
  describeCompromise,
  describeVerdict,
  plural,
} from "../utils/planner";

// request: what the user asked. estimate: the answer from /api/planner/estimate.
function TripEstimate({ request, estimate, onChangeRequest }) {
  const { destination, currency, budget, travellers } = request;
  const { levels, maxDays, feasibility, days, transportMode } = estimate;
  const place = cityOf(destination);
  const money = (amount) => formatMoney(Math.round(amount), currency);
  const verdict = feasibility && describeVerdict({ feasibility, days, budget, currency, place });
  const compromises = feasibility?.compromises ?? [];

  return (
    <div className="estimate">
      {verdict && (
        <div className={`message verdict ${verdict.tone}`} role="status">
          <h2>{verdict.title}</h2>
          {verdict.text && <p>{verdict.text}</p>}
        </div>
      )}

      {maxDays && (
        <section>
          <h2>How long can you stay?</h2>
          <dl className="max-days">
            <div>
              <dt>Comfortably</dt>
              <dd>{maxDays.comfortable ? plural(maxDays.comfortable, "day") : "Not enough yet"}</dd>
            </div>
            <div>
              <dt>On the cheapest options</dt>
              <dd>{maxDays.cheapest ? plural(maxDays.cheapest, "day") : "Not enough yet"}</dd>
            </div>
          </dl>
        </section>
      )}

      {compromises.length > 0 && (
        <section>
          <h2>{feasibility.status === "tight" ? "To travel more comfortably" : "Ways to make it work"}</h2>
          <ul className="compromises">
            {compromises.map((option) => {
              const { title, text } = describeCompromise(option, days);
              return (
                <li key={`${option.type}-${option.name ?? ""}`}>
                  <div>
                    <h3>{title}</h3>
                    {text && <p className="muted">{text}</p>}
                  </div>
                  <p className={option.fits ? "fits" : "muted"}>
                    About {money(option.total)}
                    <br />
                    {option.fits ? "Fits your budget" : "Still over budget"}
                  </p>
                  {option.type === "shorter" && (
                    <button
                      type="button"
                      className="button secondary"
                      onClick={() => onChangeRequest({ days: String(option.days) })}
                    >
                      Use {plural(option.days, "day")}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <h2>
          What {plural(days, "day")} in {place} costs
          {travellers > 1 && ` for ${travellers} people`}
        </h2>
        <div className="table-scroll">
          <table className="costs">
            <thead>
              <tr>
                <th scope="col"><span className="visually-hidden">Cost</span></th>
                {LEVELS.map(({ key, label }) => (
                  <th key={key} scope="col">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(COST_LABELS).map(([cost, label]) => (
                <tr key={cost}>
                  <th scope="row">
                    {label}
                    {cost === "transport" && <small> by {transportMode}</small>}
                  </th>
                  {LEVELS.map(({ key }) => (
                    <td key={key}>{money(levels[key].breakdown[cost])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                {LEVELS.map(({ key }) => (
                  <td key={key}>{money(levels[key].total)}</td>
                ))}
              </tr>
              <tr className="per-day">
                <th scope="row">Each full day there</th>
                {LEVELS.map(({ key }) => (
                  <td key={key}>{money(levels[key].perDay.total)}</td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="hint">
          AI estimates of typical prices, not live fares. Check real prices before you book.
        </p>
      </section>

      <div className="button-row">
        {feasibility?.status !== "too_low" && (
          <Link
            to="/trips/new"
            state={{ destination, days, currency, travellers, budget: budget ?? Math.ceil(levels.standard.total) }}
            className="button accent"
          >
            Plan this trip
          </Link>
        )}
        <Link to={destinationPath(destination)} className="button secondary">
          See places in {place}
        </Link>
      </div>
    </div>
  );
}

export default TripEstimate;
