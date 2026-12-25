import { useCallback, useEffect, useState } from 'react';
import { HOUR } from './sim/benchmark';
import { fixedController, smartController } from './sim/controllers';
import { addArrival, createState, step } from './sim/engine';
import { generateArrivals } from './sim/random';
import type { Arrival, Axis, Dir, Scenario, SimState } from './sim/types';

/** Differs from the benchmark seeds, so the live view is its own sample. */
const LIVE_SEED = 101;
/** Start with traffic already on the road. */
const WARM_UP = 90;

interface Run {
  arrivals: Arrival[][];
  fixed: SimState;
  smart: SimState;
}

function advance(run: Run): Run {
  if (run.fixed.t >= HOUR) return run;
  const events = run.arrivals[run.fixed.t];
  return {
    arrivals: run.arrivals,
    fixed: step(run.fixed, events, fixedController),
    smart: step(run.smart, events, smartController),
  };
}

function start(scenario: Scenario): Run {
  let run: Run = {
    arrivals: generateArrivals(scenario, LIVE_SEED, HOUR),
    fixed: createState(),
    smart: createState(),
  };
  for (let i = 0; i < WARM_UP; i++) run = advance(run);
  return run;
}

export function useSimulation(scenario: Scenario) {
  const [run, setRun] = useState(() => start(scenario));
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(5);
  const finished = run.fixed.t >= HOUR;

  useEffect(() => {
    if (!playing || finished) return;
    const id = setInterval(() => setRun(advance), 1000 / speed);
    return () => clearInterval(id);
  }, [playing, speed, finished]);

  const reset = useCallback((sc: Scenario) => setRun(start(sc)), []);

  /** Both signals receive the same button press. */
  const press = (event: { kind: 'emergency'; dir: Dir } | { kind: 'ped'; road: Axis }) =>
    setRun((r) => {
      const a: Arrival = { ...event, t: r.fixed.t };
      return { ...r, fixed: addArrival(r.fixed, a), smart: addArrival(r.smart, a) };
    });

  return { fixed: run.fixed, smart: run.smart, playing, setPlaying, speed, setSpeed, finished, reset, press };
}
