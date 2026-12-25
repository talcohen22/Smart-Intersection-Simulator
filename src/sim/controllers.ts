import { DIRS, axisOf, other } from './types';
import type { Axis, Controller, SimState } from './types';

export const FIXED_GREEN = 30;

export const fixedController: Controller = {
  name: 'Fixed-time signal',
  preemptsEmergencies: false,
  fixedGreen: FIXED_GREEN,
  wantsSwitch: (s) => s.signal.elapsed >= FIXED_GREEN,
};

/** Longest queue of the pair: both lanes empty side by side, so this sets the green needed. */
const longestQueue = (s: SimState, axis: Axis) =>
  Math.max(...DIRS.filter((d) => axisOf(d) === axis).map((d) => s.queues[d].length));

/** A walk across the other road needs this axis green. */
const pedWaiting = (s: SimState, axis: Axis) => s.peds[other(axis)].waitingSince !== null;

export const SMART = {
  /** Longest green while the other pair is waiting, shared according to queue length. */
  greenBudget: 90,
  maxGreen: 70,
  pedPatience: 45,
};

export const smartController: Controller = {
  name: 'Smart signal',
  preemptsEmergencies: true,
  wantsSwitch: (s) => {
    const { axis, elapsed } = s.signal;
    const next = other(axis);
    const here = longestQueue(s, axis);
    const there = longestQueue(s, next);
    const pedSince = s.peds[axis].waitingSince; // crossing this road needs the other pair green
    if (there === 0 && !pedWaiting(s, next)) return false;
    if (pedSince !== null && s.t - pedSince >= SMART.pedPatience) return true;
    if (here === 0 && !pedWaiting(s, axis)) return true;
    if (there === 0) return false;
    const share = (SMART.greenBudget * here) / (here + there);
    return elapsed >= Math.min(SMART.maxGreen, share);
  },
};
