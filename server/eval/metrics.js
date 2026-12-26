const { routeMinutes } = require("../services/travel");
const { DAY_LIMIT_MINUTES } = require("../services/optimizer");

const sum = (list) => list.reduce((a, b) => a + b, 0);

// days: lists of stops. A stop without a location is one we could not confirm.
const measurePlan = (days, budget) => {
  const stops = days.flat();
  const dayMinutes = days.map(
    (day) => sum(day.map((stop) => stop.durationMinutes)) + routeMinutes(day)
  );

  return {
    stops: stops.length,
    confirmedStops: stops.filter((stop) => stop.location).length,
    days: days.length,
    overlongDays: dayMinutes.filter((minutes) => minutes > DAY_LIMIT_MINUTES).length,
    overBudget: sum(stops.map((stop) => stop.estimatedCost)) > budget ? 1 : 0,
    travelMinutes: sum(days.map(routeMinutes)),
    legs: sum(days.map((day) => Math.max(0, day.length - 1))),
  };
};

// Adds up the plans of all trips, so long trips count for more than short ones.
const summarize = (plans) => {
  const total = (key) => sum(plans.map((plan) => plan[key]));

  return {
    trips: plans.length,
    stopsPerDay: total("stops") / total("days"),
    confirmedShare: total("confirmedStops") / total("stops"),
    overlongDayShare: total("overlongDays") / total("days"),
    overBudgetTrips: total("overBudget"),
    travelPerDay: total("travelMinutes") / total("days"),
    travelPerLeg: total("travelMinutes") / Math.max(1, total("legs")),
  };
};

module.exports = { measurePlan, summarize };
