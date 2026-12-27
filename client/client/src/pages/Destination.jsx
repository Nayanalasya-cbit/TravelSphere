import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BudgetTrim from "../components/BudgetTrim";
import DestinationLoading from "../components/DestinationLoading";
import Navbar from "../components/Navbar";
import PopularPlaces from "../components/PopularPlaces";
import SubPlaceCard from "../components/SubPlaceCard";
import api, { getErrorMessage } from "../api/client";
import {
  PLACE_CATEGORIES,
  PLACE_TAGS,
  changeDays,
  filterPlaces,
  summarizeSelection,
  toTripStart,
  togglePlace,
} from "../utils/destinations";
import { guidePath } from "../utils/guide";
import { formatMoney } from "../utils/itinerary";
import { plural } from "../utils/planner";
import "./Dashboard.css";
import "./Destination.css";

const NO_FILTERS = { search: "", category: "", tags: [], onlyFitting: false };
const NEW_PLAN = { selected: {}, budget: "", days: "", travellers: "1" };

// The choice is kept in this browser, so a refresh doesn't lose it.
const storageKey = (slug) => `destination:${slug}`;
const loadPlan = (slug) => {
  try {
    return { ...NEW_PLAN, ...JSON.parse(localStorage.getItem(storageKey(slug))) };
  } catch {
    return NEW_PLAN;
  }
};

// "himachal-pradesh" -> "Himachal Pradesh", until the server sends the real name.
const nameFromSlug = (slug) =>
  slug.replace(/-+/g, " ").replace(/(^|\s)\p{L}/gu, (letter) => letter.toUpperCase());

const toNumber = (text) => (Number(text) > 0 ? Number(text) : null);

function DestinationExplorer({ destination }) {
  const { slug, name, subPlaces, isCurated } = destination;
  const navigate = useNavigate();
  const [plan, setPlan] = useState(() => loadPlan(slug));
  const [filters, setFilters] = useState(NO_FILTERS);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey(slug), JSON.stringify(plan));
    } catch {
      // Private browsing can block storage. The page still works.
    }
  }, [slug, plan]);

  const { selected } = plan;
  const limits = {
    budget: toNumber(plan.budget),
    days: toNumber(plan.days),
    travellers: toNumber(plan.travellers) ?? 1,
  };
  const summary = summarizeSelection(subPlaces, selected, limits);
  const shown = filterPlaces(subPlaces, filters, {
    selected,
    summary,
    travellers: limits.travellers,
  });
  const usedCategories = useMemo(
    () => PLACE_CATEGORIES.filter(({ key }) => subPlaces.some(({ category }) => category === key)),
    [subPlaces]
  );

  const updatePlan = (changes) => setPlan((current) => ({ ...current, ...changes }));
  const updateFilters = (changes) => setFilters((current) => ({ ...current, ...changes }));
  const toggleTag = (tag) =>
    updateFilters({
      tags: filters.tags.includes(tag)
        ? filters.tags.filter((item) => item !== tag)
        : [...filters.tags, tag],
    });

  const isOverBudget = summary.budgetLeft !== null && summary.budgetLeft < 0;
  const isOverDays = summary.daysLeft !== null && summary.daysLeft < 0;
  const tooLong = summary.totalDays > 30;
  const money = (amount) => formatMoney(amount, "INR");

  return (
    <>
      <div className="page-header">
        <h1>{name}</h1>
        <Link to={guidePath(name)} className="button secondary">
          What to pack, eat and say
        </Link>
      </div>

      {isCurated && (
        <p className="message warning page-message" role="status">
          Curated list. Verify timings and entry fees before you go.
        </p>
      )}

      <div className="explorer-tools">
        <div className="field-row">
          <label className="field">
            Your budget (INR)
            <input
              type="number"
              min="1"
              step="any"
              value={plan.budget}
              onChange={(e) => updatePlan({ budget: e.target.value })}
            />
          </label>
          <label className="field">
            Your days
            <input
              type="number"
              min="1"
              max="30"
              value={plan.days}
              onChange={(e) => updatePlan({ days: e.target.value })}
            />
          </label>
          <label className="field">
            Travellers
            <input
              type="number"
              min="1"
              max="20"
              value={plan.travellers}
              onChange={(e) => updatePlan({ travellers: e.target.value })}
            />
          </label>
          <label className="field explorer-search">
            Search places
            <input
              type="search"
              value={filters.search}
              onChange={(e) => updateFilters({ search: e.target.value })}
            />
          </label>
        </div>

        <div className="chips" role="group" aria-label="Category">
          <button
            type="button"
            className="chip"
            aria-pressed={!filters.category}
            onClick={() => updateFilters({ category: "" })}
          >
            All
          </button>
          {usedCategories.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className="chip"
              aria-pressed={filters.category === key}
              onClick={() => updateFilters({ category: key })}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="chips" role="group" aria-label="Good for">
          {PLACE_TAGS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className="chip"
              aria-pressed={filters.tags.includes(key)}
              onClick={() => toggleTag(key)}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className="chip"
            aria-pressed={filters.onlyFitting}
            disabled={limits.budget === null && limits.days === null}
            onClick={() => updateFilters({ onlyFitting: !filters.onlyFitting })}
          >
            Still fits my budget and days
          </button>
        </div>
      </div>

      {isOverBudget && (
        <BudgetTrim
          summary={summary}
          budget={limits.budget}
          travellers={limits.travellers}
          onRemove={(ids) =>
            updatePlan({
              selected: Object.fromEntries(
                Object.entries(selected).filter(([id]) => !ids.includes(id))
              ),
            })
          }
          onChangeStay={(days) => updatePlan({ selected: days })}
        />
      )}

      {shown.length === 0 && (
        <div className="no-matches">
          <p>No places match these filters.</p>
          <button
            type="button"
            className="button secondary"
            onClick={() => setFilters(NO_FILTERS)}
          >
            Clear filters
          </button>
        </div>
      )}

      {PLACE_CATEGORIES.map(({ key, label }) => {
        const places = shown.filter(({ category }) => category === key);
        if (places.length === 0) return null;

        return (
          <section key={key} className="place-group" aria-labelledby={`group-${key}`}>
            <h2 id={`group-${key}`}>{label}</h2>
            <ul className="place-grid">
              {places.map((place) => (
                <SubPlaceCard
                  key={place.id}
                  place={place}
                  days={selected[place.id]}
                  onToggle={() => updatePlan({ selected: togglePlace(selected, place) })}
                  onChangeDays={(change) =>
                    updatePlan({ selected: changeDays(selected, place.id, change) })
                  }
                />
              ))}
            </ul>
          </section>
        );
      })}

      <p className="hint">
        Costs are rough estimates for one person per day with a simple room. Travel to {name} and
        between places is not included.
      </p>

      {summary.chosen.length > 0 && (
        <div className="selection-bar">
          <div aria-live="polite">
            <p>
              <strong>
                {plural(summary.chosen.length, "place")}, {plural(summary.totalDays, "day")}, about{" "}
                {money(summary.totalCost)}
              </strong>
            </p>
            {isOverBudget && (
              <p className="over">
                {money(-summary.budgetLeft)} over your budget.{" "}
                <a href="#budget-trim">See how to fit it</a>
              </p>
            )}
            {isOverDays && (
              <p className="over">{plural(-summary.daysLeft, "day")} more than you have.</p>
            )}
            {tooLong && <p className="over">A trip can have up to 30 days.</p>}
            {!isOverBudget && summary.budgetLeft !== null && (
              <p>{money(summary.budgetLeft)} left for getting there and extras.</p>
            )}
          </div>
          <button
            type="button"
            className="button accent"
            disabled={tooLong}
            onClick={() => navigate("/trips/new", { state: toTripStart(name, summary, limits) })}
          >
            Create this trip
          </button>
        </div>
      )}
    </>
  );
}

function Destination() {
  const { slug } = useParams();
  const [attempt, setAttempt] = useState(0);
  const key = `${slug} ${attempt}`;
  const [result, setResult] = useState({}); // { key, destination } or { key, error }

  useEffect(() => {
    const controller = new AbortController();

    // Retrying is cheap: the server joins a search that is still running.
    api
      .get(`/api/destinations/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then((res) => setResult({ key, destination: res.data }))
      .catch((err) => {
        if (controller.signal.aborted) return;
        setResult({ key, error: getErrorMessage(err, "Could not load this destination.") });
      });

    return () => controller.abort();
  }, [key, slug]);

  const { destination, error } = result.key === key ? result : {};
  const name = destination?.name ?? nameFromSlug(slug);
  const retry = () => setAttempt((count) => count + 1);

  return (
    <>
      <title>{`${name} | TravelSphere`}</title>
      <Navbar />

      <main className="page">
        <Link to="/dashboard" className="back-link">Home</Link>

        {!destination && !error && (
          <>
            <h1 className="page-message">Exploring {name}...</h1>
            <DestinationLoading key={key} onRetry={retry} />
          </>
        )}

        {error && (
          <>
            <h1 className="page-message">{name}</h1>
            <div className="message error page-message" role="alert">
              <p>{error}</p>
              <button className="button" onClick={retry}>Try again</button>
            </div>
            <h2 className="page-message">These always work</h2>
            <PopularPlaces />
          </>
        )}

        {destination && <DestinationExplorer key={slug} destination={destination} />}
      </main>
    </>
  );
}

export default Destination;
