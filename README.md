# TravelSphere

A trip planner that checks AI-suggested places against a real map, then arranges them
with its own route optimizer.

Asking an AI for an itinerary gives you places it can't confirm and routes nobody has
checked. TravelSphere lets the AI only *suggest* places. Code does the rest.

```
Gemini suggests places  ->  the map confirms them        ->  the optimizer picks,
                                                             groups and orders them
```

## Results

Measured on 20 trips (2 to 7 days), comparing the AI's own plan with the same places
arranged by the optimizer. Places were checked on OpenStreetMap only. Full table: [server/eval/REPORT.md](server/eval/REPORT.md).

| | Result |
|---|---|
| Estimated travel, typical (median) trip | 8% less |
| Estimated travel, all trips together | 21% less |
| Trips with less travel | 16 of 20, none with more |
| Largest gain (7 days in Goa) | 47% less |
| AI-only stops that could not be confirmed on the map | 15% |
| Optimizer finds the best possible plan (200 small random trips) | 99% |

The gain is largest on trips with places spread far apart. Compact cities such as
Bangkok and Varanasi showed almost none, because the AI's order was already good.

Travel times are estimates from straight-line distance. "Not confirmed" does not mean
invented: OpenStreetMap also misses some real places.

## Features

- AI itineraries with days, stops, start times and costs, validated on the server
- Places confirmed on OpenStreetMap or Wikipedia and shown on a map, with travel estimates
- Trip budget: where a budget can take you, what a place costs at three levels, how long
  the money lasts, and whether a plan is realistic, with cheaper options when it isn't
- Destination explorer: the places inside a region, with photos, filters and a live check
  against your budget and days, then one click to turn the choice into a trip
- Trip form with a live budget check and a first look at the destination while you type
- Usual weather and the best months to visit, from five years of Open-Meteo records
- Local guide in tabs: packing checklist, dishes with photos, allergens and converted
  prices, phrases read aloud, photos of the season, and a page to print or keep offline
- Emergency numbers and plug types from a checked table, never from the AI
- Spending log per trip, compared with the budget, and split between friends with the
  fewest possible payments
- Over budget? The explorer suggests which places to drop, or how many days to cut
- Every stop of a trip: visited or not, its own photos, notes, cost and map link
- The whole route in Google Maps, in visiting order, split when Google's limit is reached
- Scrapbook: drag and drop many photos at once, with progress, retry and captions
- Place suggestions while typing, from a list in the browser
- Free photos of the destination and of each stop from Wikimedia Commons, with credit
- Editor to rename, reorder, add or remove stops, plus one-click route optimization
- Trips with photos, budget and currency, saved per user
- Accounts with JWT login, password reset by email, rate limits and strict input validation

## How the optimizer works

Choosing places for several days under a time limit and one shared budget is a *team
orienteering* problem. See [optimizer.js](server/services/optimizer.js).

1. **Greedy insertion** builds a first plan.
2. **Local search** adds, moves, swaps and replaces stops.
3. **Shake and repair** removes some stops and rebuilds, to escape dead ends.
4. **Dynamic programming (Held-Karp)** finds the shortest order within each day.

`npm run benchmark` compares it with trying every possible plan on small trips.

## Design

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the data model, API and planned features.

## Tech stack

React, Vite, Leaflet · Node.js, Express, Zod · MongoDB, Mongoose · Gemini API ·
OpenStreetMap Nominatim · Cloudinary · Brevo · GitHub Actions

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
| `npm run verify`, `verify:2a`, `verify:2b`, `verify:auth` | API checks against a running local server |

## Known limits

- No live traffic, real roads or opening hours
- Trip budgets use AI estimates of typical prices, not live fares. The maths is code
- Visit times and costs are the AI's guesses, so a place that needs a whole day can be
  underestimated
- Map lookups share one request per second across all users, as the
  [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/)
  requires. Well-known sights are located in one Wikipedia request first, to save time

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL.
City names from [GeoNames](https://www.geonames.org/), CC BY 4.0.
Photos from [Wikimedia Commons](https://commons.wikimedia.org/), credited on each trip.
