// Chooses places, splits them into days and orders each day.
//
// This is a small "team orienteering" problem: each day is a route with a time
// limit, all days share one budget, and not every place has to be visited.
//   1. Greedy insertion builds a first plan.
//   2. Local search (add, move, swap, replace) improves it.
//   3. Shake and repair: take some stops out, rebuild, keep the result if better.
//      This escapes plans that no single change can improve.
//   4. The order inside a day is exact, by dynamic programming over subsets.
const { travelMinutes } = require("./travel");

const DAY_LIMIT_MINUTES = 10 * 60; // visits plus travel
const MAX_STOPS = 5;
const MAX_FOOD_STOPS = 2;
const MAX_STOPS_KEEP_ALL = 10; // same limit as the itinerary schema

// Everything is scored in minutes, so the weights can be compared:
// a place is worth VISIT_VALUE plus its priority (1 to 5) times PRIORITY_VALUE.
const VISIT_VALUE = 40;
const PRIORITY_VALUE = 25;
const CROWDING = 4; // times stops squared: spreads stops evenly over the days
const EMPTY_DAY = 200;
const OVERTIME = 5; // per minute, only when every stop must be kept

const SHAKE_ROUNDS = 150;
const SHAKE_SHARE = 0.4; // chance that a stop is taken out in one round
const SEARCH_LIMIT_MS = 500; // the search blocks the server, so cap it

// Seeded random numbers (mulberry32), so results are repeatable unless the time
// limit cuts the search short.
const createRandom = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Held-Karp: the shortest open path through all the given stops.
const findShortestRoute = (stops, travel) => {
  const n = stops.length;
  if (n <= 1) return { order: stops, minutes: 0 };

  const size = 1 << n;
  // cost[mask * n + last]: best path that visits `mask` and ends at `last`.
  const cost = new Float64Array(size * n).fill(Infinity);
  const previous = new Int8Array(size * n).fill(-1);
  for (let i = 0; i < n; i += 1) cost[(1 << i) * n + i] = 0;

  for (let mask = 1; mask < size; mask += 1) {
    for (let last = 0; last < n; last += 1) {
      const current = cost[mask * n + last];
      if (current === Infinity) continue;

      for (let next = 0; next < n; next += 1) {
        if (mask & (1 << next)) continue;

        const index = (mask | (1 << next)) * n + next;
        const candidate = current + travel[stops[last]][stops[next]];
        if (candidate < cost[index]) {
          cost[index] = candidate;
          previous[index] = last;
        }
      }
    }
  }

  let mask = size - 1;
  let last = 0;
  for (let i = 1; i < n; i += 1) {
    if (cost[mask * n + i] < cost[mask * n + last]) last = i;
  }
  const minutes = cost[mask * n + last];

  const order = [];
  while (last !== -1) {
    order.unshift(stops[last]);
    const before = previous[mask * n + last];
    mask ^= 1 << last;
    last = before;
  }

  return { order, minutes };
};

// Returns a function that scores a day (a list of place indexes) and caches it.
const createDayScorer = (places, keepAll) => {
  const travel = places.map((a) => places.map((b) => travelMinutes(a.location, b.location)));
  const cache = new Map();

  const scoreDay = (stops) => {
    if (stops.length === 0) return { score: keepAll ? -Infinity : -EMPTY_DAY, order: [] };
    if (stops.length > (keepAll ? MAX_STOPS_KEEP_ALL : MAX_STOPS)) {
      return { score: -Infinity, order: stops };
    }

    const food = stops.filter((i) => places[i].category === "food").length;
    if (!keepAll && food > MAX_FOOD_STOPS) return { score: -Infinity, order: stops };

    const visiting = stops.reduce((sum, i) => sum + places[i].durationMinutes, 0);
    if (!keepAll && visiting > DAY_LIMIT_MINUTES) return { score: -Infinity, order: stops };

    const route = findShortestRoute(stops, travel);
    const overtime = Math.max(0, visiting + route.minutes - DAY_LIMIT_MINUTES);
    if (!keepAll && overtime > 0) return { score: -Infinity, order: stops };

    const value = stops.reduce(
      (sum, i) => sum + VISIT_VALUE + (places[i].priority ?? 3) * PRIORITY_VALUE,
      0
    );

    return {
      score: value - route.minutes - CROWDING * stops.length ** 2 - OVERTIME * overtime,
      order: route.order,
      travel: route.minutes,
      overtime,
    };
  };

  return (stops) => {
    const sorted = [...stops].sort((a, b) => a - b);
    const key = sorted.join();
    if (!cache.has(key)) cache.set(key, scoreDay(sorted));
    return cache.get(key);
  };
};

const without = (stops, stop) => stops.filter((item) => item !== stop);

// places: [{ category, durationMinutes, estimatedCost, priority, location }]
// Returns { days: [[place, ...], ...], unused: [place, ...] }.
//
// Pass initialDays (lists of indexes into places) to re-plan an existing trip.
// Every stop is then kept, and days that were empty stay empty.
const optimize = ({ places, days, budget = Infinity, initialDays }) => {
  const keepAll = Boolean(initialDays);
  const scoreOf = createDayScorer(places, keepAll);
  const deadline = Date.now() + SEARCH_LIMIT_MS;

  const plan = keepAll
    ? initialDays.map((stops) => [...stops])
    : Array.from({ length: days }, () => []);
  const activeDays = plan
    .map((_, day) => day)
    .filter((day) => !keepAll || plan[day].length > 0);

  const used = new Set(plan.flat());
  let unused = new Set(places.map((_, i) => i).filter((i) => !used.has(i)));
  let spent = 0; // only used when choosing places, where the plan starts empty

  const costOf = (i) => places[i].estimatedCost;
  const score = (day) => scoreOf(plan[day]).score;

  // Best single place to add anywhere, or null. `luck` changes how attractive
  // each place looks, so a rebuild after a shake can take a different path.
  const findBestAddition = (luck) => {
    let best = null;

    for (const stop of unused) {
      if (spent + costOf(stop) > budget) continue;

      for (const day of activeDays) {
        const gain = scoreOf([...plan[day], stop]).score - score(day);
        if (!(gain > 1e-9)) continue;

        const appeal = luck ? gain * luck[stop] : gain;
        if (appeal > (best?.appeal ?? 0)) best = { appeal, stop, day };
      }
    }

    return best;
  };

  const addAllUseful = (luck) => {
    let changed = false;

    for (let best = findBestAddition(luck); best; best = findBestAddition(luck)) {
      // New array, never push(): saved plans share these arrays.
      plan[best.day] = [...plan[best.day], best.stop];
      unused.delete(best.stop);
      spent += costOf(best.stop);
      changed = true;
    }

    return changed;
  };

  // Changes two days if the total score improves.
  const tryDays = (dayA, stopsA, dayB, stopsB) => {
    const gain =
      scoreOf(stopsA).score + scoreOf(stopsB).score - score(dayA) - score(dayB);
    if (!(gain > 1e-9)) return false;

    plan[dayA] = stopsA;
    plan[dayB] = stopsB;
    return true;
  };

  const moveOrSwap = () => {
    for (const dayA of activeDays) {
      for (const dayB of activeDays) {
        if (dayA === dayB) continue;

        for (const a of plan[dayA]) {
          const restA = without(plan[dayA], a);
          if (tryDays(dayA, restA, dayB, [...plan[dayB], a])) return true;

          if (dayA > dayB) continue; // each pair only needs one swap check
          for (const b of plan[dayB]) {
            if (tryDays(dayA, [...restA, b], dayB, [...without(plan[dayB], b), a])) return true;
          }
        }
      }
    }
    return false;
  };

  const replaceWithUnused = () => {
    for (const day of activeDays) {
      for (const current of plan[day]) {
        const rest = without(plan[day], current);

        for (const stop of unused) {
          const newSpent = spent - costOf(current) + costOf(stop);
          if (newSpent > budget) continue;
          if (!(scoreOf([...rest, stop]).score - score(day) > 1e-9)) continue;

          plan[day] = [...rest, stop];
          unused.delete(stop);
          unused.add(current);
          spent = newSpent;
          return true;
        }
      }
    }
    return false;
  };

  const improve = (luck) => {
    if (!keepAll) addAllUseful(luck);

    let improved = true;
    while (improved && Date.now() < deadline) {
      improved = moveOrSwap() || (!keepAll && (replaceWithUnused() || addAllUseful()));
    }
  };

  const random = createRandom(1);

  const shake = () => {
    for (const day of activeDays) {
      for (const stop of [...plan[day]]) {
        if (random() >= SHAKE_SHARE) continue;

        if (!keepAll) {
          plan[day] = without(plan[day], stop);
          unused.add(stop);
          spent -= costOf(stop);
          continue;
        }

        // Every stop must stay, so move it to a random day instead.
        const target = activeDays[Math.floor(random() * activeDays.length)];
        if (target !== day && plan[day].length > 1 && plan[target].length < MAX_STOPS_KEEP_ALL) {
          plan[day] = without(plan[day], stop);
          plan[target] = [...plan[target], stop];
        }
      }
    }
  };

  const totalScore = () => activeDays.reduce((sum, day) => sum + score(day), 0);
  const save = () => ({ total: totalScore(), plan: [...plan], unused: new Set(unused), spent });
  const restore = (saved) => {
    saved.plan.forEach((stops, day) => {
      plan[day] = stops;
    });
    unused = new Set(saved.unused);
    spent = saved.spent;
  };

  improve();
  let best = save();

  for (let round = 0; round < SHAKE_ROUNDS && Date.now() < deadline; round += 1) {
    shake();
    improve(places.map(() => 0.2 + random()));

    if (totalScore() > best.total + 1e-9) best = save();
    else restore(best);
  }

  restore(best);

  // The score also rewards evenly filled days, which can cost extra travel. When
  // re-planning a trip, only accept more travel if it shortens days that are too long.
  // Otherwise keep the same stops on each day and just put them in the best order.
  if (keepAll) {
    const total = (dayPlans, key) =>
      activeDays.reduce((sum, day) => sum + scoreOf(dayPlans[day])[key], 0);

    const addsTravel = total(plan, "travel") > total(initialDays, "travel");
    const cutsOvertime = total(plan, "overtime") < total(initialDays, "overtime");
    if (addsTravel && !cutsOvertime) restore({ ...best, plan: initialDays });
  }

  return {
    days: plan.map((stops) => scoreOf(stops).order.map((i) => places[i])),
    unused: [...unused].map((i) => places[i]),
  };
};

module.exports = { optimize, findShortestRoute, createDayScorer, createRandom, DAY_LIMIT_MINUTES };
