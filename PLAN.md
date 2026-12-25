# Smart Intersection Simulator: Plan

**Goal:** officials watch both signals handle the same traffic and see which reduces load, and by how much.
**Stack:** React, TypeScript, Vite, MUI (custom theme), SVG drawing, Vitest. No backend or login. Saved results (added later): each verdict shown is kept in `localStorage`, newest first, up to 20.

## 1. Data model
```ts
type Dir = 'N'|'S'|'E'|'W';  type Axis = 'NS'|'EW';
type Scenario  = { name: string; rates: Record<Dir, number>; pedsPerHour: number; emergenciesPerHour: number };
type Arrival   = { t: number; kind: 'car'|'ped'|'emergency'; dir?: Dir; road?: Axis };
type Signal    = { axis: Axis; stage: 'green'|'yellow'|'allRed'; elapsed: number };
type SimState  = { t: number; signal: Signal; queues: Record<Dir, number[]>;  // arrival times
                   peds: PedState; emergencies: Emergency[]; stats: Stats };
type Controller = (s: SimState) => 'hold'|'switch';
type Stats     = { avgWait; maxWait; avgQueue; leftWaiting; pedAvgWait; emergencyAvgDelay };
```
- The engine is pure, in 1 s steps: `step(state, arrivals, controller)`. It enforces all safety rules, so no controller can break them.
- **Fair comparison:** seeded arrivals, identical for both signals. Live view runs both side by side. The verdict comes from 20 one-hour runs per signal, shown as average and range.
- **Smart signal:** after the minimum green, switch if this pair is empty and the other has demand, or the other's score (cars + time waited, plus pedestrians) is clearly higher. Forced switch before 90 s. Emergencies override the score.
- `localStorage`: last-used traffic settings only.

## 2. Components and files
```
src/sim/        types, random (seeded arrivals), engine, controllers, benchmark, scenarios, engine.test
src/components/ Intersection (SVG), ScenarioPanel (presets, sliders), PlaybackControls
                (play, speed, reset, ambulance, pedestrian), LiveStats, Verdict
src/            App, theme, useSimulation, storage
```
One screen: controls, then the two intersections, then the verdict in plain language ("Cars wait X% less").

## 3. Edge cases
- Event ending: West (900/h) exceeds fixed-time capacity (about 770/h), so its queue keeps growing. Cars still queued count toward waiting time.
- Emergencies from conflicting directions: serve in arrival order. Same axis: serve together.
- Emergency during a pedestrian crossing: the crossing finishes first.
- Pedestrians on both roads: serve in alternate phases. Repeat presses count once.
- No traffic: the smart signal stays where it is. Zero rates must not produce NaN.
- Changing traffic mid-run resets both signals, keeping the comparison fair.

## 4. Ambiguities and suggested assumptions
| Question | Assumption |
|---|---|
| Which signals react to emergencies? | Smart only. Fixed-time stays a plain timer, and the screen says so. |
| May an emergency cut safety timings? | No. Minimum green, yellow, all-red and crossings always complete. |
| How does an emergency pass a queue? | Detected on arrival, moves to the front, clears in 2 s of green. |
| Which green allows crossing a road? | The other pair's. It lasts at least 15 s from the walk signal. No turning cars. |
| Pedestrians on the fixed signal? | Walk starts during the other pair's green if it can finish within the 30 s. |
| Pedestrian and emergency volumes (not given) | 30/h per road and 4/h, adjustable, plus manual buttons. |
| Does the 90 s rule apply per car? | No, per direction: time a queue faces no green. It outranks everything except safety timings and an active emergency. |
| Cars leaving during yellow? | None. |
| Only three scenarios listed | Use those three plus custom sliders. |
| What does "reduce load" measure? | Headline: average car wait. Also queue length and cars left waiting. |
| What goes in `localStorage` with history out of scope? | Settings only. |
