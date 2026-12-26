const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  calculateTrip,
  findMaxDays,
  checkFeasibility,
  estimateTrip,
  rankDestinations,
} = require("../services/tripCalculator");

const levels = (budget, standard, luxury) => ({ budget, standard, luxury });
const createProfile = (changes) => ({
  transport: levels(1000, 3000, 9000),
  stay: levels(500, 2000, 8000),
  food: levels(300, 800, 2500),
  localTransport: levels(100, 300, 1000),
  activities: levels(100, 400, 1500),
  offSeason: { months: [6, 7], savingPercent: 30 },
  nearby: [{ name: "Smaller Town", dailyCostPercent: 50, reason: "Close by" }],
  ...changes,
});
const profile = createProfile();

test("adds up a trip: nights are days minus one, rooms are shared by two", () => {
  // 3 travellers need 2 rooms. 3 days have 2 nights.
  const { total, breakdown } = calculateTrip(profile, { days: 3, travellers: 3, level: "budget" });
  assert.equal(breakdown.transport, 3000);
  assert.equal(breakdown.stay, 2000);
  assert.equal(breakdown.food, 2700);
  assert.equal(breakdown.localTransport + breakdown.activities, 1800);
  assert.equal(breakdown.buffer, 950);
  assert.equal(total, 10450);
});

test("a day trip needs no room", () => {
  const { breakdown } = calculateTrip(profile, { days: 1, travellers: 2, level: "luxury" });
  assert.equal(breakdown.stay, 0);
});

test("max days is the longest trip that still fits, and one more would not", () => {
  for (const budget of [2000, 5000, 9999, 25000]) {
    const options = { budget, travellers: 1, level: "budget" };
    const days = findMaxDays(profile, options);
    const cost = (length) => calculateTrip(profile, { ...options, days: length }).total;
    assert.ok(cost(days) <= budget);
    assert.ok(cost(days + 1) > budget);
  }
});

test("max days is 0 when the journey alone is too expensive, and never above 30", () => {
  assert.equal(findMaxDays(profile, { budget: 900, travellers: 1, level: "budget" }), 0);
  assert.equal(findMaxDays(profile, { budget: 1e9, travellers: 1, level: "budget" }), 30);
});

test("status follows the three levels exactly", () => {
  const request = { days: 4, travellers: 2 };
  const total = (level) => calculateTrip(profile, { ...request, level }).total;
  const statusFor = (budget) => checkFeasibility(profile, { ...request, budget }).status;

  assert.equal(statusFor(total("budget") - 1), "too_low");
  assert.equal(statusFor(total("budget")), "tight");
  assert.equal(statusFor(total("standard")), "comfortable");
  assert.equal(statusFor(total("luxury")), "luxury");
});

test("explains a low budget with the biggest costs and the exact shortfall", () => {
  const { shortfall, reasons } = checkFeasibility(profile, { budget: 900, days: 3, travellers: 1 });
  assert.equal(shortfall, calculateTrip(profile, { days: 3, travellers: 1, level: "budget" }).total - 900);
  assert.equal(reasons.length, 2);
  assert.ok(reasons[0].amount >= reasons[1].amount);
  assert.ok(reasons.some(({ cost, exceedsBudget }) => cost === "transport" && exceedsBudget));
});

test("every compromise is cheaper, and 'fits' is never wrong", () => {
  for (let budget = 500; budget < 12000; budget += 250) {
    const request = { budget, days: 7, travellers: 1 };
    const { status, compromises } = checkFeasibility(profile, request);
    const level = status === "tight" ? "standard" : "budget";
    const { total } = calculateTrip(profile, { ...request, level });

    for (const option of compromises) {
      assert.ok(option.total < total);
      assert.equal(option.fits, option.total <= budget);
    }
  }
});

test("does not suggest the cheaper month when it is already chosen", () => {
  const { compromises } = checkFeasibility(profile, { budget: 3000, days: 7, travellers: 1, month: 6 });
  assert.ok(!compromises.some(({ type }) => type === "offSeason"));
});

test("combines a shorter trip and a cheaper month when neither is enough alone", () => {
  const expensiveJourney = createProfile({ transport: levels(5000, 6000, 9000), nearby: [] });
  const { compromises } = checkFeasibility(expensiveJourney, { budget: 6000, days: 7, travellers: 1 });
  const combined = compromises.find(({ type }) => type === "shorterOffSeason");
  assert.ok(combined.fits);
  assert.ok(combined.days < 7);
});

test("never suggests a one-day trip as a compromise", () => {
  for (let budget = 1500; budget < 6000; budget += 100) {
    const { compromises } = checkFeasibility(profile, { budget, days: 6, travellers: 1 });
    assert.ok(compromises.every(({ days }) => days === undefined || days >= 2));
  }
});

test("a place listed as affordable is affordable for the days asked", () => {
  for (let budget = 3000; budget < 40000; budget += 1000) {
    const { affordable } = rankDestinations([{ name: "A", reason: "", profile }], {
      budget,
      days: 4,
      travellers: 1,
    });
    assert.ok(affordable.every(({ maxDays }) => maxDays >= 4));
  }
});

test("without days, uses the longest comfortable trip", () => {
  const result = estimateTrip(profile, { budget: 20000, travellers: 1 });
  assert.equal(result.days, result.maxDays.comfortable);
  assert.equal(result.feasibility.status, "comfortable");
});

test("without a budget, gives the three totals and no verdict", () => {
  const { levels: totals, feasibility, maxDays } = estimateTrip(profile, { days: 3, travellers: 1 });
  assert.ok(totals.budget.total < totals.standard.total);
  assert.ok(totals.standard.total < totals.luxury.total);
  assert.equal(feasibility, null);
  assert.equal(maxDays, null);
});

test("ranks affordable places by comfort and separates the rest", () => {
  const places = [
    { name: "Dear", reason: "", profile: createProfile({ transport: levels(90000, 95000, 99000) }) },
    { name: "Tight", reason: "", profile: createProfile({ stay: levels(500, 9000, 9900) }) },
    { name: "Easy", reason: "", profile },
  ];
  const { affordable, outOfReach } = rankDestinations(places, { budget: 17000, days: 4, travellers: 1 });
  assert.deepEqual(affordable.map(({ name }) => name), ["Easy", "Tight"]);
  assert.deepEqual(outOfReach.map(({ name }) => name), ["Dear"]);
});
