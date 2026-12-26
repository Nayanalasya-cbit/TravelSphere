# TravelSphere

A trip planner that checks AI-suggested places against a real map, then arranges them
with its own route optimizer.

Asking an AI for an itinerary gives you places it can't confirm and routes nobody has
checked. TravelSphere lets the AI only *suggest* places. Code does the rest.

```
Gemini suggests places  ->  OpenStreetMap confirms them  ->  the optimizer picks,
                                                             groups and orders them
```

## Results

Measured on 18 trips (2 to 7 days), comparing the AI's own plan with the same places
arranged by the optimizer. Full table: [server/eval/REPORT.md](server/eval/REPORT.md).

| | Result |
|---|---|
| Estimated travel, typical (median) trip | 10% less |
| Estimated travel, all trips together | 22% less |
| Largest gain (7 days in Goa) | 47% less |
| AI-only stops that could not be confirmed on the map | 15% |
| Optimizer finds the best possible plan (200 small random trips) | 99% |

The gain is largest on trips with places spread far apart. Compact cities such as
Bangkok and Varanasi showed none, because the AI's order was already good.

Travel times are estimates from straight-line distance. "Not confirmed" does not mean
invented: OpenStreetMap also misses some real places.

## Features

- AI itineraries with days, stops, visit times and costs, validated on the server
- Places confirmed on OpenStreetMap and shown on a map, with travel estimates
- Editor to rename, reorder, add or remove stops, plus one-click route optimization
- Trips with photos, budget and currency, saved per user
- Accounts with JWT login, rate limits and strict input validation

## How the optimizer works

Choosing places for several days under a time limit and one shared budget is a *team
orienteering* problem. See [optimizer.js](server/services/optimizer.js).

1. **Greedy insertion** builds a first plan.
2. **Local search** adds, moves, swaps and replaces stops.
3. **Shake and repair** removes some stops and rebuilds, to escape dead ends.
4. **Dynamic programming (Held-Karp)** finds the shortest order within each day.

`npm run benchmark` compares it with trying every possible plan on small trips.

## Tech stack

React, Vite, Leaflet · Node.js, Express, Zod · MongoDB, Mongoose · Gemini API ·
OpenStreetMap Nominatim · Cloudinary · GitHub Actions

## Run it locally

You need Node.js 22, a MongoDB database, and Cloudinary and Gemini keys.

```bash
# Terminal 1
cd server
cp .env.example .env      # then fill in your values
npm install
npm start

# Terminal 2
cd client/client
cp .env.example .env
npm install
npm run dev
```

## Tests

Run these in `server`:

| Command | What it does |
|---|---|
| `npm test` | Unit tests. No keys, network or database needed |
| `npm run benchmark` | Optimizer compared with the best possible plans |
| `npm run eval` | AI only compared with AI + map + optimizer. Repeats use saved answers |
| `npm run verify`, `verify:2a`, `verify:2b` | API checks against a running local server |

## Known limits

- No live traffic, real roads or opening hours
- Visit times and costs are the AI's guesses, so a place that needs a whole day can be
  underestimated
- Map lookups share one request per second across all users, as the
  [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/)
  requires, so the first plan for a new city is slow

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL.
