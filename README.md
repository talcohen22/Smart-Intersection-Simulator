# Smart Intersection Simulator

Is it worth replacing a fixed-time traffic signal with a smart one? This app lets city officials watch both handle the same traffic and see the difference.

## What it does

- **Watch:** two copies of a four-way intersection run live, one per signal.
- **Compare:** a plain-language verdict based on 20 simulated hours.
- **Experiment:** pick a scenario or enter your own traffic, send ambulances, press pedestrian buttons.
- **Look back:** results are saved in the browser, with an all-time summary.

Average car wait in the built-in scenarios:

| Scenario | Fixed-time | Smart |
|---|---|---|
| Morning rush | 27 s | 12 s |
| Quiet night | 14 s | 7 s |
| Event ending | 122 s | 26 s |

## Run it

You need Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Open the address shown in the terminal. Other commands: `npm test`, `npm run build`, `npm run preview`.

## Key decisions

| Decision | Why |
|---|---|
| Simulation logic (`src/sim`) is separate from the React screens | It can be tested without a browser |
| The engine enforces the safety timings | A signal's logic cannot shorten them |
| Both signals get the same seeded random traffic | The comparison is fair and repeatable |
| The smart signal shares green time by queue length and skips empty roads | Officials can understand it |
| `localStorage`, no backend or login | Simplest option that keeps results |

## Assumptions

- A green lasts at least 10 s; each change is 3 s yellow, then 2 s all-red.
- One lane per direction, no turning, one car every 2 s on green.
- No direction waits over 90 s for a green, unless an emergency vehicle takes precedence.
- Only the smart signal gives emergency vehicles priority. They never drive through red.
- A 15 s crossing always finishes. On the fixed signal it must fit within the 30 s green.
- Pedestrians (30 per road per hour) and emergency vehicles (4 per hour) were not specified; both are adjustable.

## Read the results with care

- The smart signal was tuned on the three built-in scenarios.
- "Event ending" sends more cars from the West than the fixed timer can clear, which widens the gap.
- Saved results stay in one browser. The list holds up to 20.

## What I'd do next

1. Compare against a better-tuned fixed timer with emergency priority.
2. Calibrate with real counts from the intersection.
3. Add turning lanes and traffic that changes through the day.
4. Let officials export or share results.
5. Add automated tests for the screens.
