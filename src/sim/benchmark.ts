import { fixedController, smartController } from './controllers';
import { createState, getStats, step } from './engine';
import { generateArrivals } from './random';
import type { Arrival, Controller, Scenario, Stats } from './types';

export const RUNS = 20;
export const HOUR = 3600;
/** Traffic the smart signal's settings were not tuned on. */
const BENCHMARK_SEED = 1000;

export interface Benchmark {
  fixed: Stats;
  smart: Stats;
  /** Percent less car waiting with the smart signal; negative means more. Null without cars. */
  reduction: { average: number; worst: number; best: number } | null;
  smartWins: number;
  runs: number;
}

export function simulate(arrivals: Arrival[][], c: Controller): Stats {
  let state = createState();
  for (const events of arrivals) state = step(state, events, c);
  return getStats(state);
}

function average(all: Stats[]): Stats {
  const mean = (key: keyof Stats) => {
    const values = all.map((s) => s[key]).filter((v): v is number => v !== null);
    return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  };
  const max = (key: keyof Stats) => {
    const values = all.map((s) => s[key]).filter((v): v is number => v !== null);
    return values.length ? Math.max(...values) : null;
  };
  return {
    avgWait: mean('avgWait'),
    maxWait: max('maxWait') ?? 0,
    avgQueue: mean('avgQueue') ?? 0,
    leftWaiting: mean('leftWaiting') ?? 0,
    pedAvgWait: mean('pedAvgWait'),
    emergencyAvgDelay: mean('emergencyAvgDelay'),
    emergencyMaxDelay: max('emergencyMaxDelay'),
  };
}

export function runBenchmark(scenario: Scenario, runs = RUNS, duration = HOUR): Benchmark {
  const fixed: Stats[] = [];
  const smart: Stats[] = [];
  for (let seed = 1; seed <= runs; seed++) {
    const arrivals = generateArrivals(scenario, BENCHMARK_SEED + seed, duration);
    fixed.push(simulate(arrivals, fixedController));
    smart.push(simulate(arrivals, smartController));
  }
  const f = average(fixed);
  const s = average(smart);
  const percent = (a: number, b: number) => (a > 0 ? ((a - b) / a) * 100 : 0);
  const perRun = fixed.flatMap((x, i) => {
    const y = smart[i].avgWait;
    return x.avgWait !== null && y !== null ? [percent(x.avgWait, y)] : [];
  });
  return {
    fixed: f,
    smart: s,
    reduction:
      f.avgWait !== null && s.avgWait !== null
        ? { average: percent(f.avgWait, s.avgWait), worst: Math.min(...perRun), best: Math.max(...perRun) }
        : null,
    smartWins: perRun.filter((p) => p > 0).length,
    runs: perRun.length,
  };
}
