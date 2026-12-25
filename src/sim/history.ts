import type { Benchmark } from './benchmark';
import type { Scenario, Stats } from './types';
import { isValidDraft, toDraft } from './validation';

/** A result exactly as it was shown, so it stays the same when reopened. */
export interface SavedResult {
  id: string; // the traffic conditions, so each set of conditions is listed once
  savedAt: number;
  scenario: Scenario;
  result: Benchmark;
}

export const HISTORY_LIMIT = 20;

export const conditionsId = (s: Scenario) =>
  [s.rates.N, s.rates.S, s.rates.E, s.rates.W, s.pedsPerHour, s.emergenciesPerHour].join('-');

const hasTraffic = (s: Scenario) =>
  Object.values(s.rates).some((v) => v > 0) || s.pedsPerHour > 0 || s.emergenciesPerHour > 0;

/** Newest first. Seeing the same conditions again moves them to the top. */
export function addResult(list: SavedResult[], scenario: Scenario, result: Benchmark, now: number): SavedResult[] {
  if (!hasTraffic(scenario)) return list;
  const id = conditionsId(scenario);
  const entry = { id, savedAt: now, scenario, result };
  return [entry, ...list.filter((e) => e.id !== id)].slice(0, HISTORY_LIMIT);
}

const isNumberOrNull = (v: unknown) => v === null || typeof v === 'number';

const STAT_KEYS: (keyof Stats)[] = [
  'avgWait', 'maxWait', 'avgQueue', 'leftWaiting', 'pedAvgWait', 'emergencyAvgDelay', 'emergencyMaxDelay',
];

export function isSavedResult(value: unknown): value is SavedResult {
  try {
    const e = value as SavedResult;
    const r = e.result;
    return (
      typeof e.id === 'string' &&
      typeof e.savedAt === 'number' &&
      typeof e.scenario.name === 'string' &&
      isValidDraft(toDraft(e.scenario)) &&
      [r.fixed, r.smart].every((s) => STAT_KEYS.every((k) => isNumberOrNull(s[k]))) &&
      (r.reduction === null || [r.reduction.average, r.reduction.worst, r.reduction.best].every(Number.isFinite)) &&
      typeof r.runs === 'number' &&
      typeof r.smartWins === 'number'
    );
  } catch {
    return false;
  }
}

export interface ModeSummary {
  avgWait: number | null;
  avgQueue: number | null;
  pedAvgWait: number | null;
  emergencyAvgDelay: number | null;
}

export interface Summary {
  count: number;
  withCars: number;
  smartBetter: number;
  fixedBetter: number;
  fixed: ModeSummary;
  smart: ModeSummary;
}

/** Below this percentage the two signals count as about the same. */
export const SAME_WITHIN_PERCENT = 3;

const mean = (values: (number | null)[]) => {
  const known = values.filter((v): v is number => v !== null);
  return known.length ? known.reduce((a, b) => a + b, 0) / known.length : null;
};

/** Every saved set of conditions counts once, however busy it is. */
export function summarize(list: SavedResult[]): Summary {
  const withCars = list.filter((e) => e.result.reduction !== null);
  const mode = (key: 'fixed' | 'smart'): ModeSummary => ({
    avgWait: mean(withCars.map((e) => e.result[key].avgWait)),
    avgQueue: mean(withCars.map((e) => e.result[key].avgQueue)),
    pedAvgWait: mean(list.map((e) => e.result[key].pedAvgWait)),
    emergencyAvgDelay: mean(list.map((e) => e.result[key].emergencyAvgDelay)),
  });
  const changes = withCars.map((e) => e.result.reduction!.average);
  return {
    count: list.length,
    withCars: withCars.length,
    smartBetter: changes.filter((c) => c >= SAME_WITHIN_PERCENT).length,
    fixedBetter: changes.filter((c) => c <= -SAME_WITHIN_PERCENT).length,
    fixed: mode('fixed'),
    smart: mode('smart'),
  };
}
