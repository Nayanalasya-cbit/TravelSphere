import { formatMoney } from "./itinerary";

export const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleString("en", { month: "long" })
);

export const LEVELS = [
  { key: "budget", label: "Minimum" },
  { key: "standard", label: "Average" },
  { key: "luxury", label: "Luxury" },
];

export const COST_LABELS = {
  transport: "Getting there and back",
  stay: "Stay",
  food: "Food",
  localTransport: "Local transport",
  activities: "Activities",
  buffer: "10% for surprises",
};

export const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

const listMonths = (months) =>
  new Intl.ListFormat("en", { type: "disjunction" }).format(months.map((m) => MONTHS[m - 1]));

// [11, 12, 1, 2, 7] -> "July and November to February". A run may cross the new year.
export function describeMonths(months) {
  if (months.length === 12) return "any month";

  const has = (month) => months.includes(((month + 11) % 12) + 1);
  const runs = months
    .filter((month) => !has(month - 1)) // where a run starts
    .map((start) => {
      let length = 1;
      while (has(start + length)) length += 1;
      const first = MONTHS[start - 1];
      const last = MONTHS[(start + length - 2) % 12];
      if (length === 1) return first;
      return `${first} ${length === 2 ? "and" : "to"} ${last}`;
    });

  return runs.length > 1 ? new Intl.ListFormat("en").format(runs) : runs[0];
}

// The headline and explanation for each result of the feasibility check.
export function describeVerdict({ feasibility, days, budget, currency, place }) {
  const { status, shortfall, reasons } = feasibility;
  const length = plural(days, "day");
  const missing = formatMoney(Math.ceil(shortfall), currency);

  if (status === "luxury") {
    return { tone: "", title: `Your budget covers ${length} in ${place} in style` };
  }
  if (status === "comfortable") {
    return { tone: "", title: `Your budget comfortably covers ${length} in ${place}` };
  }
  if (status === "tight") {
    return {
      tone: "warning",
      title: `${length} in ${place} is possible, but tight`,
      text: `You'd need basic rooms and street food. A comfortable trip costs about ${missing} more.`,
    };
  }

  const blocker = reasons.find(({ exceedsBudget }) => exceedsBudget);
  const costs = reasons
    .map(({ cost, amount }) => `${COST_LABELS[cost].toLowerCase()} (${formatMoney(amount, currency)})`)
    .join(" and ");

  return {
    tone: "error",
    title: `Your budget is about ${missing} short for ${length} in ${place}`,
    text: blocker
      ? `${COST_LABELS[blocker.cost]} alone costs about ${formatMoney(blocker.amount, currency)}, more than your ${formatMoney(budget, currency)}.`
      : `Even the cheapest version needs more. The biggest costs are ${costs}.`,
  };
}

export function describeCompromise(option, days) {
  switch (option.type) {
    case "shorter":
      return { title: `Stay ${plural(option.days, "day")} instead of ${days}` };
    case "offSeason":
      return { title: `Go in ${listMonths(option.months)}`, text: "Fares and rooms cost less then." };
    case "nearby":
      return { title: `Stay in ${option.name}`, text: option.reason };
    case "shorterOffSeason":
      return { title: `Go for ${plural(option.days, "day")} in ${listMonths(option.months)}` };
    default:
      return { title: "" };
  }
}
