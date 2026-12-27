import Icon from "../Icon";
import PackingList from "./PackingList";

function IconCards({ items }) {
  return (
    <ul className="icon-cards">
      {items.map(({ icon, text }) => (
        <li key={text}>
          <Icon name={icon} />
          <p>{text}</p>
        </li>
      ))}
    </ul>
  );
}

function Overview({ guide, notes }) {
  return (
    <div className="guide">
      <section className="wide">
        <h2>What to bring</h2>
        <IconCards items={guide.packing.map(({ kind, text }) => ({ icon: kind, text }))} />
      </section>
      <section className="wide">
        <h2>Local customs</h2>
        <IconCards items={guide.customs.map(({ topic, text }) => ({ icon: topic, text }))} />
      </section>
      <section>
        <h2>Packing checklist</h2>
        <PackingList guide={guide} notes={notes} />
      </section>
      <section>
        <h2>Getting around</h2>
        <ul>{guide.transport.map((tip) => <li key={tip}>{tip}</li>)}</ul>
      </section>
    </div>
  );
}

export default Overview;
