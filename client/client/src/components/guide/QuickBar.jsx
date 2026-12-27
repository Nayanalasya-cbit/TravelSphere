import Icon from "../Icon";

const list = (items) => new Intl.ListFormat("en").format(items);

// Emergency numbers and plugs come from a checked table on the server, not from the AI.
function QuickBar({ guide }) {
  const { country, sim, airport } = guide;

  return (
    <ul className="quick-bar" aria-label="Good to know">
      <li className="emergency">
        <Icon name="phone" />
        <div>
          <h3>Emergency{country && `, ${country.name}`}</h3>
          {country?.emergency ? (
            country.emergency.map(({ label, number }) => (
              <p key={label}>
                {label}: <a href={`tel:${number}`}>{number}</a>
              </p>
            ))
          ) : (
            <p>
              No checked number for here. Look it up on{" "}
              <a href="https://www.gov.uk/foreign-travel-advice" target="_blank" rel="noreferrer">
                official travel advice
              </a>{" "}
              before you go.
            </p>
          )}
        </div>
      </li>
      <li>
        <Icon name="plug" />
        <div>
          <h3>Plugs</h3>
          {country?.plugs ? (
            <p>
              Type {list(country.plugs)}, {country.volts}
            </p>
          ) : (
            <p>Not known. Take a universal adapter.</p>
          )}
        </div>
      </li>
      <li>
        <Icon name="sim" />
        <div>
          <h3>SIM and eSIM</h3>
          <p>{sim || "Ask at the airport or your hotel."}</p>
        </div>
      </li>
      <li>
        <Icon name="plane" />
        <div>
          <h3>From the airport</h3>
          {airport.length > 0 ? (
            airport.map((option) => <p key={option}>{option}</p>)
          ) : (
            <p>No airport transfer listed.</p>
          )}
        </div>
      </li>
    </ul>
  );
}

export default QuickBar;
