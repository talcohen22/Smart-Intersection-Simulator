import { AXES, DIRS, axisOf, other } from './types';
import type { Arrival, Axis, Controller, SimState, Stats } from './types';

export const RULES = {
  yellow: 3,
  allRed: 2,
  minGreen: 10,
  maxRedWait: 90,
  walk: 15,
  secondsPerCar: 2,
} as const;

const CLEARANCE = RULES.yellow + RULES.allRed;

export function createState(): SimState {
  return {
    t: 0,
    signal: { axis: 'NS', stage: 'green', elapsed: 0 },
    queues: { N: [], S: [], E: [], W: [] },
    redSince: { N: null, S: null, E: null, W: null },
    peds: { NS: { waitingSince: null, walkLeft: 0 }, EW: { waitingSince: null, walkLeft: 0 } },
    emergencies: [],
    totals: {
      departed: 0, departedWait: 0, maxWait: 0, queueSeconds: 0, pedServed: 0, pedWait: 0,
      emergencyServed: 0, emergencyDelay: 0, emergencyMaxDelay: 0,
    },
  };
}

function cloneState(s: SimState): SimState {
  return {
    t: s.t,
    signal: { ...s.signal },
    queues: { N: s.queues.N.slice(), S: s.queues.S.slice(), E: s.queues.E.slice(), W: s.queues.W.slice() },
    redSince: { ...s.redSince },
    peds: { NS: { ...s.peds.NS }, EW: { ...s.peds.EW } },
    emergencies: s.emergencies.map((e) => ({ ...e })),
    totals: { ...s.totals },
  };
}

const walkActive = (s: SimState) => AXES.some((r) => s.peds[r].walkLeft > 0);

/** Safety rules come first: no controller can end a short green or cut a crossing. */
function shouldSwitch(s: SimState, c: Controller): boolean {
  const { axis, elapsed } = s.signal;
  if (elapsed < RULES.minGreen || walkActive(s)) return false;
  if (c.preemptsEmergencies && s.emergencies.length > 0) {
    // Serve in arrival order: the oldest emergency decides which pair should be green.
    return axisOf(s.emergencies[0].dir) !== axis;
  }
  const deadline = RULES.maxRedWait - CLEARANCE;
  const overdue = DIRS.some((d) => {
    const since = s.redSince[d];
    return axisOf(d) !== axis && since !== null && s.t - since >= deadline;
  });
  return overdue || c.wantsSwitch(s);
}

/** A walk may start only if it cannot push anyone past the 90 second limit. */
function mayStartWalk(s: SimState, c: Controller, road: Axis): boolean {
  const { axis, stage, elapsed } = s.signal;
  if (stage !== 'green' || axis !== other(road)) return false;
  if (c.fixedGreen !== undefined) return elapsed + RULES.walk <= c.fixedGreen;
  if (c.preemptsEmergencies && s.emergencies.some((e) => axisOf(e.dir) !== axis)) return false;
  return DIRS.every((d) => {
    const since = s.redSince[d];
    return axisOf(d) === axis || since === null || s.t - since + RULES.walk + CLEARANCE <= RULES.maxRedWait;
  });
}

function receive(s: SimState, a: Arrival): void {
  if (a.kind === 'car') s.queues[a.dir].push(s.t);
  else if (a.kind === 'ped') {
    const p = s.peds[a.road];
    if (p.waitingSince === null) p.waitingSince = s.t; // repeat presses count once
  } else s.emergencies.push({ dir: a.dir, arrivedAt: s.t, served: 0 });
}

/** A button press from the screen, applied without moving the clock. */
export function addArrival(prev: SimState, a: Arrival): SimState {
  const s = cloneState(prev);
  receive(s, a);
  return s;
}

/** Advance one second. `arrivals` are the events happening during this second. */
export function step(prev: SimState, arrivals: Arrival[], c: Controller): SimState {
  const s = cloneState(prev);
  const sig = s.signal;

  for (const a of arrivals) receive(s, a);

  // Signal changes
  if (sig.stage === 'green') {
    if (shouldSwitch(s, c)) {
      sig.stage = 'yellow';
      sig.elapsed = 0;
    }
  } else if (sig.stage === 'yellow' && sig.elapsed >= RULES.yellow) {
    sig.stage = 'allRed';
    sig.elapsed = 0;
  } else if (sig.stage === 'allRed' && sig.elapsed >= RULES.allRed) {
    sig.stage = 'green';
    sig.axis = other(sig.axis);
    sig.elapsed = 0;
  }

  // Pedestrian walk signals
  for (const road of AXES) {
    const p = s.peds[road];
    if (p.waitingSince !== null && p.walkLeft === 0 && mayStartWalk(s, c, road)) {
      s.totals.pedServed += 1;
      s.totals.pedWait += s.t - p.waitingSince;
      p.waitingSince = null;
      p.walkLeft = RULES.walk;
    }
  }

  // Waiting-for-green timers
  for (const d of DIRS) {
    const hasGreen = sig.stage === 'green' && sig.axis === axisOf(d);
    if (hasGreen || s.queues[d].length === 0) s.redSince[d] = null;
    else s.redSince[d] ??= s.t;
  }

  // The second passes
  s.t += 1;
  sig.elapsed += 1;
  for (const road of AXES) if (s.peds[road].walkLeft > 0) s.peds[road].walkLeft -= 1;

  // Departures
  // An ambulance needs its full time within one green.
  for (const e of s.emergencies) {
    if (sig.stage !== 'green' || sig.axis !== axisOf(e.dir)) e.served = 0;
  }
  if (sig.stage === 'green') {
    for (const d of DIRS) {
      if (axisOf(d) !== sig.axis) continue;
      const emergency = s.emergencies.find((e) => e.dir === d);
      if (emergency) {
        // Cars pull aside; the emergency vehicle takes the lane.
        emergency.served += 1;
        if (emergency.served >= RULES.secondsPerCar) {
          const delay = Math.max(0, s.t - emergency.arrivedAt - RULES.secondsPerCar);
          s.totals.emergencyServed += 1;
          s.totals.emergencyDelay += delay;
          s.totals.emergencyMaxDelay = Math.max(s.totals.emergencyMaxDelay, delay);
          s.emergencies.splice(s.emergencies.indexOf(emergency), 1);
        }
      } else if (sig.elapsed % RULES.secondsPerCar === 0 && s.queues[d].length > 0) {
        const wait = s.t - s.queues[d].shift()!;
        s.totals.departed += 1;
        s.totals.departedWait += wait;
        s.totals.maxWait = Math.max(s.totals.maxWait, wait);
      }
    }
  }

  for (const d of DIRS) s.totals.queueSeconds += s.queues[d].length;
  return s;
}

/** Cars, pedestrians and emergencies still waiting count toward the averages. */
export function getStats(s: SimState): Stats {
  const t = s.totals;
  let cars = t.departed;
  let wait = t.departedWait;
  let maxWait = t.maxWait;
  let leftWaiting = 0;
  for (const d of DIRS) {
    for (const arrived of s.queues[d]) {
      wait += s.t - arrived;
      maxWait = Math.max(maxWait, s.t - arrived);
      leftWaiting += 1;
    }
  }
  cars += leftWaiting;

  let peds = t.pedServed;
  let pedWait = t.pedWait;
  for (const road of AXES) {
    const since = s.peds[road].waitingSince;
    if (since !== null) {
      peds += 1;
      pedWait += s.t - since;
    }
  }

  let emergencies = t.emergencyServed;
  let delay = t.emergencyDelay;
  let maxDelay = t.emergencyMaxDelay;
  for (const e of s.emergencies) {
    const d = Math.max(0, s.t - e.arrivedAt - RULES.secondsPerCar);
    emergencies += 1;
    delay += d;
    maxDelay = Math.max(maxDelay, d);
  }

  return {
    avgWait: cars ? wait / cars : null,
    maxWait,
    avgQueue: s.t ? t.queueSeconds / s.t : 0,
    leftWaiting,
    pedAvgWait: peds ? pedWait / peds : null,
    emergencyAvgDelay: emergencies ? delay / emergencies : null,
    emergencyMaxDelay: emergencies ? maxDelay : null,
  };
}
