// All budget maths. Pure functions: no AI, network or database, so every rule is testable.
//
// A cost profile describes one destination, seen from one starting place:
//   transport      return journey, per person
//   stay           one room for one night
//   food, localTransport, activities   per person per day
// Each has three levels: { budget, standard, luxury }.
const LEVELS = ["budget", "standard", "luxury"];
const DAILY_COSTS = ["food", "localTransport", "activities"];

const PEOPLE_PER_ROOM = 2;
const BUFFER = 0.1; // for surprises, on top of everything
const MAX_DAYS = 30;
const MIN_STAY = 2; // never suggest travelling there for a single day

const sum = (values) => values.reduce((a, b) => a + b, 0);
const roomsFor = (travellers) => Math.ceil(travellers / PEOPLE_PER_ROOM);

// Cost of the whole trip for everyone, at one level.
const calculateTrip = (profile, { days, travellers, level }) => {
  const breakdown = {
    transport: profile.transport[level] * travellers,
    stay: profile.stay[level] * roomsFor(travellers) * (days - 1), // 3 days = 2 nights
  };
  for (const cost of DAILY_COSTS) breakdown[cost] = profile[cost][level] * travellers * days;
  breakdown.buffer = sum(Object.values(breakdown)) * BUFFER;

  return { total: sum(Object.values(breakdown)), breakdown };
};

// What one full day costs everyone, including the night.
const calculateDay = (profile, { travellers, level }) => {
  const breakdown = { stay: profile.stay[level] * roomsFor(travellers) };
  for (const cost of DAILY_COSTS) breakdown[cost] = profile[cost][level] * travellers;

  return { total: sum(Object.values(breakdown)), breakdown };
};

// The longest trip the budget covers, or 0 when even one day is too much.
const findMaxDays = (profile, { budget, travellers, level }) => {
  let days = 0;
  while (
    days < MAX_DAYS &&
    calculateTrip(profile, { days: days + 1, travellers, level }).total <= budget
  ) {
    days += 1;
  }
  return days;
};

const mapLevels = (costs, change) =>
  Object.fromEntries(LEVELS.map((level) => [level, change(costs[level])]));

// Off season lowers the journey and the room. Food and tickets stay the same.
const inCheaperMonth = (profile) => {
  const factor = 1 - profile.offSeason.savingPercent / 100;
  return {
    ...profile,
    transport: mapLevels(profile.transport, (cost) => cost * factor),
    stay: mapLevels(profile.stay, (cost) => cost * factor),
  };
};

// Same journey, but cheaper days once there.
const inNearbyPlace = (profile, { dailyCostPercent }) => {
  const changed = { ...profile };
  for (const cost of ["stay", ...DAILY_COSTS]) {
    changed[cost] = mapLevels(profile[cost], (value) => (value * dailyCostPercent) / 100);
  }
  return changed;
};

// Ways to make the trip fit, each with its own calculated total.
const findCompromises = (profile, { budget, days, travellers, level, month }) => {
  const totalFor = (changed, length = days) =>
    calculateTrip(changed, { days: length, travellers, level }).total;
  const currentTotal = totalFor(profile);
  const options = [];

  const shorter = findMaxDays(profile, { budget, travellers, level });
  if (shorter >= MIN_STAY && shorter < days) {
    options.push({ type: "shorter", days: shorter, total: totalFor(profile, shorter) });
  }

  const { months, savingPercent } = profile.offSeason;
  const cheaperMonths = months.includes(month) || savingPercent === 0 ? [] : months;
  if (cheaperMonths.length > 0) {
    options.push({
      type: "offSeason",
      months: cheaperMonths,
      total: totalFor(inCheaperMonth(profile)),
    });
  }

  for (const place of profile.nearby) {
    options.push({
      type: "nearby",
      name: place.name,
      reason: place.reason,
      total: totalFor(inNearbyPlace(profile, place)),
    });
  }

  // When no single change is enough, try a shorter trip in a cheaper month.
  if (cheaperMonths.length > 0 && !options.some(({ total }) => total <= budget)) {
    const cheaper = inCheaperMonth(profile);
    const length = findMaxDays(cheaper, { budget, travellers, level });
    if (length >= MIN_STAY && length < days) {
      options.push({
        type: "shorterOffSeason",
        days: length,
        months: cheaperMonths,
        total: totalFor(cheaper, length),
      });
    }
  }

  return options
    .filter(({ total }) => total < currentTotal)
    .map((option) => ({ ...option, fits: option.total <= budget }))
    .toSorted((a, b) => b.fits - a.fits || a.total - b.total);
};

// status: "luxury" | "comfortable" | "tight" | "too_low"
const checkFeasibility = (profile, { budget, days, travellers, month }) => {
  const trips = Object.fromEntries(
    LEVELS.map((level) => [level, calculateTrip(profile, { days, travellers, level })])
  );

  let status = "too_low";
  if (budget >= trips.luxury.total) status = "luxury";
  else if (budget >= trips.standard.total) status = "comfortable";
  else if (budget >= trips.budget.total) status = "tight";

  if (status === "luxury" || status === "comfortable") {
    return { status, shortfall: 0, reasons: [], compromises: [] };
  }

  // A tight budget is compared with a comfortable trip, a low one with the cheapest trip.
  const level = status === "tight" ? "standard" : "budget";
  const { total, breakdown } = trips[level];

  return {
    status,
    shortfall: total - budget,
    // The biggest costs first, because that is where savings matter.
    reasons: Object.entries(breakdown)
      .filter(([cost]) => cost !== "buffer")
      .map(([cost, amount]) => ({ cost, amount, exceedsBudget: amount > budget }))
      .toSorted((a, b) => b.amount - a.amount)
      .slice(0, 2),
    compromises: findCompromises(profile, { budget, days, travellers, level, month }),
  };
};

// Everything the "one destination" screen shows. budget and days are each optional,
// but one of them is needed. Without days, the longest comfortable trip is used,
// or the longest cheap one when comfort would allow only a day.
const estimateTrip = (profile, { budget, days, travellers, month }) => {
  const maxDays = budget && {
    comfortable: findMaxDays(profile, { budget, travellers, level: "standard" }),
    cheapest: findMaxDays(profile, { budget, travellers, level: "budget" }),
  };
  const longest =
    maxDays?.comfortable >= MIN_STAY ? maxDays.comfortable : maxDays?.cheapest || 1;
  const length = days ?? longest;

  return {
    days: length,
    levels: Object.fromEntries(
      LEVELS.map((level) => [
        level,
        {
          ...calculateTrip(profile, { days: length, travellers, level }),
          perDay: calculateDay(profile, { travellers, level }),
        },
      ])
    ),
    maxDays: maxDays ?? null,
    feasibility: budget
      ? checkFeasibility(profile, { budget, days: length, travellers, month })
      : null,
  };
};

// Sorts suggested places into what the budget covers and what it just misses.
const rankDestinations = (places, { budget, days, travellers }) => {
  const ranked = places.map(({ name, reason, profile }) => {
    const { levels, maxDays, feasibility } = estimateTrip(profile, { budget, days, travellers });
    return {
      name,
      reason,
      status: feasibility.status,
      cheapestTotal: levels.budget.total,
      comfortableTotal: levels.standard.total,
      // For a tight budget, comfort isn't possible for this many days.
      maxDays: feasibility.status === "tight" ? maxDays.cheapest : maxDays.comfortable,
    };
  });
  const order = ["luxury", "comfortable", "tight"];

  return {
    affordable: ranked
      .filter(({ status }) => status !== "too_low")
      .toSorted((a, b) => order.indexOf(a.status) - order.indexOf(b.status)),
    outOfReach: ranked
      .filter(({ status }) => status === "too_low")
      .toSorted((a, b) => a.cheapestTotal - b.cheapestTotal)
      .slice(0, 3),
  };
};

module.exports = {
  LEVELS,
  MAX_DAYS,
  calculateTrip,
  findMaxDays,
  checkFeasibility,
  estimateTrip,
  rankDestinations,
};
