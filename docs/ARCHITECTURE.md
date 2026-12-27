# TravelSphere architecture

## Principle: AI suggests, code decides

The AI only provides things code can't know: names of places, typical prices, local
tips. Every answer is checked against a schema. All totals, limits, routes and verdicts
come from tested code, so they are repeatable and can be explained.

| Question | Who answers it |
|---|---|
| What does a room in Goa usually cost? | AI estimate, checked and cached for 30 days |
| Does ₹20,000 cover 5 days for 2 people? | `tripCalculator.js` |
| Which sights are worth seeing? | AI suggestions, checked on the map |
| In which order? | `optimizer.js` |
| What is the emergency number? | **Never the AI.** Curated data with a source link |

## Stack

| Part | Choice | Why |
|---|---|---|
| Client | React, Vite, plain CSS, Leaflet | Already in place. Installable later as a PWA, so no separate mobile app |
| Server | Node.js, Express, Zod | One language, strict validation at the edge |
| Data | MongoDB, Mongoose | Trips are read and saved as one document |
| AI | Gemini, JSON output | Structured answers, checked again with Zod |
| Files | Cloudinary | Storage and delivery of photos |
| Places | Wikipedia, OpenStreetMap Nominatim | Free, no key. Nominatim: one request per second |
| Weather | Open-Meteo | Free without a key for non-commercial use, with attribution |
| Exchange rates | Frankfurter | Free daily reference rates, no key |

There is no free source of live flight and hotel prices, so prices are AI estimates and
are labelled as such. To use a paid price API later, replace `costEstimator.js`. The
calculator doesn't change.

## Data model

Embedded in its parent when always read together and limited in size. A separate
collection when it grows without limit or is shared.

```
User      name, email (unique), password (hash), avatar, passwordChangedAt,
          resetTokenHash, resetTokenExpiresAt

Trip      title, destination, description, budget, currency, days, createdBy -> User,
          image, imageCredit { author, license, licenseUrl, pageUrl },
          itinerary { days [{ title, stops [{ name, category, durationMinutes,
                      estimatedCost, notes, visited, location { lat, lon } }] }] },
          photos [{ url, publicId, caption, place, credit, addedAt }],       max 40
          members [{ name }],                                       max 12
          packing [{ text, packed }], savedDishes [{ name, price }]

Destination  slug (unique), name, expiresAt
             subPlaces [{ id, name, category, vibe, highlights, avgDailyCost (INR),
                          recommendedDays, bestSeason, tags, location, photo }]   max 16
             Shared by all users. When the AI fails, a curated list from
             server/data/curatedDestinations.js is shown instead, with a note

Expense   tripId -> Trip (index), title, amount, category,
          paidBy, splitBetween [member id]      empty when not shared

Place     key (unique), result, expiresAt (deleted automatically)
          Shared cache: map lookups, photo searches, price estimates, local
          guides, usual weather
```

Planned:

```
Trip      + startDate                                               for a forecast

Expense   + currency, spentOn
```

## API

All routes need `Authorization: Bearer <token>`, except the public auth routes. Errors are
`{ message, errors?: [{ field, message }] }`.

| Route | Does |
|---|---|
| `POST /api/auth/register`, `/login`, `/forgot-password`, `/reset-password` | Accounts (public) |
| `GET`, `PUT /api/users/profile` | Profile |
| `GET /api/trips/my-trips` | All my trips, without scrapbook photos |
| `POST /api/trips`, `GET`, `PUT`, `DELETE /api/trips/:id` | One trip |
| `POST /api/trips/:id/photos` | Add one photo. The client sends several side by side |
| `PATCH`, `DELETE /api/trips/:id/photos/:photoId` | Caption, delete |
| `POST /api/planner/discover` | Budget first: places it can cover |
| `POST /api/planner/estimate` | Place first, or both: costs, max days, verdict, compromises |
| `GET /api/destinations/:slug` | Places inside a destination |
| `POST /api/guides` | Local guide |
| `PATCH /api/trips/:id/guide` | Saves the packing list and dishes |
| `GET /api/rates/:base/:quote` | Daily exchange rate |
| `GET`, `POST /api/trips/:id/expenses`, `DELETE .../:expenseId` | Spending |
| `PATCH /api/trips/:id/visited` | Marks one stop as visited |
| `POST /api/trips/:id/photos/import` | Copies a free photo into the scrapbook |
| `POST /api/trips/:id/members`, `DELETE .../:memberId` | Who shares the costs |
| `GET /api/trips/:id/balances` | Who owes whom, with the fewest payments |
| `GET /api/weather/:destination` | Usual weather per month, best months |
| `POST /api/ai/itinerary`, `/api/ai/optimize` | Day plan, shorter route |
| `POST /api/photos/search`, `/import` | Free photos |

## Budget rules (`tripCalculator.js`)

- Nights are days minus one. Two people share a room.
- 10% is added for surprises.
- Three levels: minimum, average, luxury.
- **Max days** is the longest trip whose total stays within the budget, up to 30.
- **Verdict:** `too_low` below the minimum total, `tight` below the average total,
  `comfortable` below the luxury total, otherwise `luxury`.
- **Compromises** are recalculated, never guessed: fewer days (at least 2), a cheaper
  month, a cheaper town nearby, or fewer days in a cheaper month.

## Local guide

- The AI writes packing, customs, food and phrases. **Emergency numbers, plugs and the local
  currency never come from the AI**, but from `server/data/countries.js`. Countries whose
  sources disagree have no number there, and the page links to official advice.
- Diets are corrected by code: a dish with milk, eggs or fish can't stay "vegan".
- Dish photos are used only if the Wikipedia article is about food and Commons knows the
  photographer and licence.
- Where English is spoken, plain English phrases are rejected and slang is asked for.
- Allergy cards are fixed text in `allergyCards.js`. No native speaker has checked them yet.
- Saved per place and month: on the server for all users, and in the browser as a copy.

## Weather rules (`climate.js`)

- A rainy day has at least 2.5 mm. Rainy days are scaled to a 30-day month.
- A month gets one point per degree of its usual high below 18 °C or above 30 °C, and one
  per rainy day over 5. Months within 3 points of the best one are the best time to visit.

## Splitting costs (`splitBill.js`)

- Works in whole paise or cents, so shares always add up to the exact amount.
- A group of n people whose balances add up to 0 can settle in n - 1 payments. The fewest
  payments come from finding the most such groups, with dynamic programming over all
  subsets of people. That takes 2^n steps, so a trip can have up to 12 people.

## Over-budget suggestions (`budgetTrim.js`, in the browser)

- Removals that are enough on their own come first. Among those: places more than 3 hours
  from all others, or similar to a cheaper choice, then the largest saving.
- When no single place is enough, places are added in that order until the rest fits.
- The alternative keeps every place and takes days from the most expensive ones first.

## Google Maps links (`maps.js`)

Google allows 9 stops between start and end, but only 3 in phone browsers. Longer routes are
split, and each part starts where the last one ended.

## Times of day

Start times are worked out in the browser from 9 AM, visit lengths and travel, and are not
saved. They never go out of date when a stop moves.

## Planned screens

| Screen | Layout |
|---|---|
| Safety | Emergency numbers and links to official visa and travel advice pages |

Visa rules, emergency numbers and safety advice must come from official sources with a
date and a link. A wrong AI answer there can hurt someone.
