# Itinerary evaluation

20 trips, model `gemini-3.5-flash-lite`, 2026-12-26.

## 1. Same places, different arrangement

The AI's own places, first in the AI's order and then arranged by the optimizer.
This isolates the effect of the algorithm.

| | AI order | Optimizer |
|---|---|---|
| Travel per day | 44 min | 35 min |
| Days over 10 hours | 0% | 0% |

**Change in daily travel: -21%** over all trips.
Typical (median) trip: -8%. Trips with less travel: 16 of 20.

| Trip | AI order, total travel | Optimizer | Change |
|---|---|---|---|
| goa-3 | 213 min | 213 min | 0% |
| hyderabad-2 | 116 min | 107 min | -8% |
| jaipur-3 | 88 min | 74 min | -16% |
| kyoto-4 | 147 min | 138 min | -6% |
| paris-3 | 184 min | 132 min | -28% |
| mysuru-2-low | 12 min | 12 min | 0% |
| singapore-3 | 95 min | 80 min | -16% |
| udaipur-2 | 33 min | 33 min | 0% |
| bangkok-4 | 98 min | 97 min | -1% |
| goa-7 | 539 min | 288 min | -47% |
| delhi-3-low | 303 min | 199 min | -34% |
| london-5 | 161 min | 141 min | -12% |
| varanasi-2 | 29 min | 29 min | 0% |
| rome-3 | 112 min | 103 min | -8% |
| munnar-3 | 148 min | 98 min | -34% |
| mumbai-2 | 117 min | 96 min | -18% |
| dubai-4 | 168 min | 159 min | -5% |
| new-york-4 | 104 min | 95 min | -9% |
| hampi-2 | 60 min | 57 min | -5% |
| darjeeling-3 | 97 min | 80 min | -18% |

## 2. Whole pipeline

Different places are chosen here, so compare travel per leg, not per day.

| | AI only | AI + map + optimizer |
|---|---|---|
| Stops found on the map | 85% | 100% |
| Trips over budget | 0 of 20 | 0 of 20 |
| Days over 10 hours | 0% | 0% |
| Stops per day | 3.6 | 3.5 |
| Travel per leg | 23 min | 18 min |

## How to read this

- Travel times are estimates from straight-line distance, the same for every column.
  The optimizer minimises this same estimate.
- "Not on the map" does not prove a place is invented. OpenStreetMap misses some real
  places, mostly small cafes.
- The pipeline removes unconfirmed places and enforces budget and day length, so good
  scores there show that the rules work, not that the trips are more enjoyable.
- Costs and visit times are the AI's own guesses.

Map data © OpenStreetMap contributors.
