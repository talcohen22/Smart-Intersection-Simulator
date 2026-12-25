import { RULES } from './engine';
import type { Dir, Scenario } from './types';

const clearance = RULES.yellow + RULES.allRed;
/** Longest green that still keeps the other pair's red within the limit. */
const longestGreen = RULES.maxRedWait - 2 * clearance;

/**
 * The most cars an hour any signal can pass, counting the busiest North/South lane plus
 * the busiest East/West lane: they can never be green together.
 */
export const MAX_CRITICAL_FLOW = Math.floor(
  (3600 / RULES.secondsPerCar) * (longestGreen / (longestGreen + clearance)),
);

export function overload({ rates }: Scenario): { lanes: [Dir, Dir]; flow: number } | null {
  const lanes: [Dir, Dir] = [rates.N >= rates.S ? 'N' : 'S', rates.E >= rates.W ? 'E' : 'W'];
  const flow = rates[lanes[0]] + rates[lanes[1]];
  return flow > MAX_CRITICAL_FLOW ? { lanes, flow } : null;
}
