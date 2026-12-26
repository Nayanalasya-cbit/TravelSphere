// Compares the optimizer with the true best plan on small random trips, and times
// it on large ones. No AI, network or database. Run with: npm run benchmark
const { optimize, createDayScorer, createRandom } = require("../services/optimizer");

const SMALL_TRIPS = 200;

// Places in a few clusters, like the towns around a destination.
const createPlaces = (random, count) => {
  const centers = Array.from({ length: 4 }, () => [15 + random() * 0.6, 73.7 + random() * 0.6]);

  return Array.from({ length: count }, () => {
    const [lat, lon] = centers[Math.floor(random() * centers.length)];
    return {
      category: random() < 0.25 ? "food" : "sight",
      durationMinutes: 45 + Math.floor(random() * 8) * 15,
      estimatedCost: Math.floor(random() * 10) * 100,
      priority: 1 + Math.floor(random() * 5),
      location: { lat: lat + random() * 0.08, lon: lon + random() * 0.08 },
    };
  });
};

const scorePlan = (places, days) => {
  const scoreOf = createDayScorer(places, false);
  return days.reduce((sum, day) => sum + scoreOf(day.map((p) => places.indexOf(p))).score, 0);
};

// Tries every way to put each place on a day or leave it out.
const findBestScore = (places, dayCount, budget) => {
  const scoreOf = createDayScorer(places, false);
  const days = Array.from({ length: dayCount }, () => []);
  let best = -Infinity;

  const visit = (index, spent) => {
    if (index === places.length) {
      best = Math.max(best, days.reduce((sum, day) => sum + scoreOf(day).score, 0));
      return;
    }
    visit(index + 1, spent);
    if (spent + places[index].estimatedCost > budget) return;
    for (const day of days) {
      day.push(index);
      visit(index + 1, spent + places[index].estimatedCost);
      day.pop();
    }
  };

  visit(0, 0);
  return best;
};

const runSmallTrips = (count = SMALL_TRIPS) => {
  const random = createRandom(7);
  const gaps = [];

  for (let i = 0; i < count; i += 1) {
    const places = createPlaces(random, 9);
    const budget = 1500 + Math.floor(random() * 3000);
    const best = findBestScore(places, 2, budget);
    const { days } = optimize({ places, days: 2, budget });
    const found = scorePlan(places, days);
    const cost = days.flat().reduce((sum, place) => sum + place.estimatedCost, 0);

    // Beating the best plan is impossible, so it means a rule was broken.
    if (cost > budget || found > best + 1e-6) throw new Error(`Trip ${i}: invalid plan`);
    gaps.push(Math.max(0, best - found) / Math.abs(best));
  }

  return {
    optimalShare: gaps.filter((gap) => gap < 1e-9).length / gaps.length,
    averageGap: gaps.reduce((a, b) => a + b, 0) / gaps.length,
    worstGap: Math.max(...gaps),
  };
};

const timeLargeTrips = () => {
  const random = createRandom(11);
  const times = Array.from({ length: 20 }, () => {
    const places = createPlaces(random, 40);
    const start = performance.now();
    optimize({ places, days: 14, budget: 20000 });
    return performance.now() - start;
  }).sort((a, b) => a - b);

  return { median: times[10], slowest: times[19] };
};

if (require.main === module) {
  const percent = (value) => `${(value * 100).toFixed(1)}%`;
  const small = runSmallTrips();
  const large = timeLargeTrips();

  console.log(`${SMALL_TRIPS} small trips (9 places, 2 days), compared with trying every plan:`);
  console.log(`  best possible plan found: ${percent(small.optimalShare)}`);
  console.log(`  average gap to the best:  ${percent(small.averageGap)}`);
  console.log(`  worst gap to the best:    ${percent(small.worstGap)}`);
  console.log("20 large trips (40 places, 14 days):");
  console.log(`  median ${large.median.toFixed(0)} ms, slowest ${large.slowest.toFixed(0)} ms`);
}

module.exports = { runSmallTrips };
