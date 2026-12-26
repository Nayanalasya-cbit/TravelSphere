const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  optimize,
  findShortestRoute,
  createRandom,
  DAY_LIMIT_MINUTES,
} = require("../services/optimizer");
const { routeMinutes } = require("../services/travel");
const { runSmallTrips } = require("../eval/benchmark-optimizer");
const { place } = require("./helpers");

const at = (name, lat, lon, changes) => place(name, { location: { lat, lon }, ...changes });
const names = (stops) => stops.map((stop) => stop.name);

test("finds the shortest route through a day", () => {
  // Points on a line, given out of order: distance is the difference.
  const positions = [0, 3, 1, 2];
  const travel = positions.map((a) => positions.map((b) => Math.abs(a - b)));
  const { order, minutes } = findShortestRoute([0, 1, 2, 3], travel);
  assert.equal(minutes, 3);
  assert.ok(["0,2,3,1", "1,3,2,0"].includes(order.join()));
});

test("puts nearby places on the same day", () => {
  const places = [
    at("North 1", 15.6, 73.74),
    at("South 1", 15.0, 74.0),
    at("North 2", 15.61, 73.75),
    at("South 2", 15.01, 74.01),
  ];
  const { days } = optimize({ places, days: 2 });
  for (const day of days) {
    assert.equal(day.length, 2);
    assert.equal(names(day)[0].slice(0, 5), names(day)[1].slice(0, 5));
  }
});

test("respects the budget, the day limit and the food limit", () => {
  const places = Array.from({ length: 20 }, (_, i) =>
    at(`P${i}`, 15 + i * 0.01, 73.8, {
      durationMinutes: 150,
      estimatedCost: 300,
      category: i % 2 ? "food" : "sight",
    })
  );
  const { days, unused } = optimize({ places, days: 3, budget: 2000 });

  assert.ok(days.flat().reduce((sum, p) => sum + p.estimatedCost, 0) <= 2000);
  assert.equal(days.flat().length + unused.length, places.length);
  for (const day of days) {
    const minutes = day.reduce((sum, p) => sum + p.durationMinutes, 0) + routeMinutes(day);
    assert.ok(minutes <= DAY_LIMIT_MINUTES);
    assert.ok(day.filter((p) => p.category === "food").length <= 2);
  }
});

test("fills the days instead of saving every minute of travel", () => {
  // 16 places spread over about 60 km, 90 minutes each.
  const places = Array.from({ length: 16 }, (_, i) =>
    at(`P${i}`, 15.2 + (i % 4) * 0.13, 73.75 + Math.floor(i / 4) * 0.07)
  );
  const { days } = optimize({ places, days: 4 });
  assert.ok(days.every((day) => day.length >= 3));
});

test("prefers must-see places when time is short", () => {
  const places = [1, 5, 2, 4].map((priority) =>
    at(`Priority ${priority}`, 15.5, 73.8, { priority, durationMinutes: 280 })
  );
  const { days } = optimize({ places, days: 1 });
  assert.deepEqual(names(days[0]).sort(), ["Priority 4", "Priority 5"]);
});

test("re-planning keeps every stop, keeps free days, and cuts travel", () => {
  const places = [
    at("North 1", 15.6, 73.74),
    at("South 1", 15.0, 74.0),
    at("North 2", 15.61, 73.75),
    at("South 2", 15.01, 74.01),
  ];
  const before = routeMinutes([places[0], places[1]]) + routeMinutes([places[2], places[3]]);
  const { days } = optimize({ places, initialDays: [[0, 1], [], [2, 3]] });

  assert.equal(days[1].length, 0);
  assert.deepEqual(names(days.flat()).sort(), names(places).sort());
  assert.ok(routeMinutes(days[0]) + routeMinutes(days[2]) < before);
});

test("re-planning never adds travel unless a day is too long", () => {
  const random = createRandom(5);

  for (let trip = 0; trip < 40; trip += 1) {
    const places = Array.from({ length: 8 }, (_, i) =>
      at(`P${i}`, 15 + random() * 0.4, 73.8 + random() * 0.4, { durationMinutes: 30 })
    );
    const initialDays = [[0, 1, 2, 3, 4, 5], [6, 7]]; // uneven on purpose
    const travel = (days) => days.reduce((sum, day) => sum + routeMinutes(day), 0);
    const before = initialDays.map((day) => day.map((i) => places[i]));
    const tooLong = before.some((day) => day.length * 30 + routeMinutes(day) > DAY_LIMIT_MINUTES);

    const { days } = optimize({ places, initialDays });
    assert.equal(days.flat().length, places.length);
    if (!tooLong) assert.ok(travel(days) <= travel(before));
  }
});

test("matches the best possible plan on small trips", () => {
  const { averageGap } = runSmallTrips(30);
  assert.ok(averageGap < 0.01, `average gap was ${averageGap}`);
});
