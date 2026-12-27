import { formatPrice } from "../../utils/guide";
import { ALLERGENS } from "../../utils/allergyCards";

const labelOf = (name) => ALLERGENS.find(({ key }) => key === name)?.label ?? name;

// The whole guide without photos: light to print, or to keep as a PDF for places
// without mobile data.
function PrintGuide({ guide, notes }) {
  const { country } = guide;
  const packing = notes.packing.length > 0 ? notes.packing : guide.packing;

  return (
    <div className="print-guide">
      <div className="no-print">
        <p>
          Everything on one page, without photos. In the print window, choose &quot;Save as PDF&quot; to
          keep it on your phone for places without internet.
        </p>
        <button type="button" className="button" onClick={() => window.print()}>
          Print or save as PDF
        </button>
      </div>

      <section>
        <h2>Good to know</h2>
        <ul>
          <li>
            Emergency:{" "}
            {country?.emergency
              ? country.emergency.map(({ label, number }) => `${label} ${number}`).join("; ")
              : "look up the number on official travel advice"}
          </li>
          {country?.plugs && <li>Plugs: type {country.plugs.join(", ")}, {country.volts}</li>}
          <li>SIM: {guide.sim}</li>
          {guide.airport.map((option) => <li key={option}>Airport: {option}</li>)}
          {guide.transport.map((option) => <li key={option}>{option}</li>)}
        </ul>
      </section>
      <section>
        <h2>Packing</h2>
        <ul className="print-checks">
          {packing.map(({ text, packed }) => <li key={text}>{packed ? "☑" : "☐"} {text}</li>)}
        </ul>
      </section>
      <section>
        <h2>Customs</h2>
        <ul>{guide.customs.map(({ text }) => <li key={text}>{text}</li>)}</ul>
      </section>
      <section>
        <h2>{guide.isEnglish ? "Local words" : `Phrases in ${guide.language}`}</h2>
        <table>
          <tbody>
            {guide.phrases.map(({ meaning, local, pronunciation }) => (
              <tr key={`${meaning}-${local}`}>
                <td><strong>{local}</strong></td>
                {!guide.isEnglish && <td>{pronunciation}</td>}
                <td>{meaning}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h2>Food</h2>
        <table>
          <tbody>
            {guide.dishes.map((dish) => (
              <tr key={dish.name}>
                <td><strong>{dish.name}</strong></td>
                <td>{formatPrice(dish, guide.currency)}</td>
                <td>
                  {dish.description.replace(/\.$/, "")}
                  {dish.allergens.length > 0 &&
                    `. Can contain: ${dish.allergens.map(({ name }) => labelOf(name).toLowerCase()).join(", ")}.`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default PrintGuide;
