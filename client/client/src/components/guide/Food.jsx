import { useState } from "react";
import { Link } from "react-router-dom";
import AllergyCard from "./AllergyCard";
import DishCard from "./DishCard";
import { useSharedData } from "../../hooks/useSharedData";
import { DIETS, estimateDailyFood, formatPrice } from "../../utils/guide";
import { CURRENCIES, formatMoney } from "../../utils/itinerary";

function Food({ place, guide, notes, tripCurrency }) {
  const [diet, setDiet] = useState("");
  const [showsCard, setShowsCard] = useState(false);
  const [target, setTarget] = useState(tripCurrency);
  const { dishes, currency } = guide;

  const needsRate = target !== currency;
  const rate = useSharedData(needsRate && `/api/rates/${currency}/${target}`);
  const convert = needsRate && rate.data ? { currency: target, rate: rate.data.rate } : null;

  const shown = dishes.filter(({ diets }) => !diet || diets.includes(diet));
  const daily = estimateDailyFood(dishes);
  const dailyInTarget = needsRate ? convert && daily * convert.rate : daily;

  const toggleSave = (dish) => {
    const isSaved = notes.savedDishes.some(({ name }) => name === dish.name);
    notes.save({
      savedDishes: isSaved
        ? notes.savedDishes.filter(({ name }) => name !== dish.name)
        : [...notes.savedDishes, { name: dish.name, price: formatPrice(dish, currency) }],
    });
  };

  return (
    <div className="guide-food">
      <div className="food-budget">
        <label className="field">
          Show prices in
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            {CURRENCIES.map((code) => (
              <option key={code}>{code}</option>
            ))}
          </select>
        </label>
        <div>
          <p>
            Eating three of these dishes a day costs about{" "}
            <strong>{formatMoney(daily, currency)}</strong>
            {convert && <strong> ({formatMoney(dailyInTarget, target)})</strong>} for one person.
          </p>
          {needsRate && rate.error && (
            <p className="hint">
              {rate.error}{" "}
              <button type="button" className="text-button" onClick={rate.retry}>Try again</button>
            </p>
          )}
          {convert && <p className="hint">Daily reference rate. Your bank&apos;s rate will differ.</p>}
        </div>
        {dailyInTarget !== null && (
          <Link
            to="/trips/new"
            state={{
              destination: place,
              currency: target,
              dailyFood: { amount: dailyInTarget, currency: target },
            }}
            className="button accent"
          >
            Plan a trip with this food cost
          </Link>
        )}
      </div>

      <div className="food-tools">
        <div className="chips" role="group" aria-label="Diet">
          <button type="button" className="chip" aria-pressed={!diet} onClick={() => setDiet("")}>
            Everything
          </button>
          {DIETS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className="chip"
              aria-pressed={diet === key}
              onClick={() => setDiet(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="button" onClick={() => setShowsCard(true)}>
          Show allergy card
        </button>
      </div>

      <p className="message warning">
        Diets and allergens are AI guesses about the usual recipe. If you have an allergy,
        always ask the kitchen.
      </p>

      {shown.length === 0 && <p>No dish in this guide is marked for that diet.</p>}
      <ul className="dish-grid">
        {shown.map((dish) => (
          <DishCard
            key={dish.name}
            dish={dish}
            currency={currency}
            convert={convert}
            isSaved={notes.savedDishes.some(({ name }) => name === dish.name)}
            onToggleSave={() => toggleSave(dish)}
          />
        ))}
      </ul>

      {showsCard && (
        <AllergyCard
          languageCode={guide.languageCode}
          language={guide.language}
          onClose={() => setShowsCard(false)}
        />
      )}
    </div>
  );
}

export default Food;
