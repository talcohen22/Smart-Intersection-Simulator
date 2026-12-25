import { describe, expect, it } from 'vitest';
import { runBenchmark } from './benchmark';
import { HISTORY_LIMIT, addResult, isSavedResult, summarize } from './history';
import { PRESETS } from './scenarios';

const result = runBenchmark(PRESETS[0], 2, 300);

describe('saved results', () => {
  it('lists each set of conditions once, newest first', () => {
    let list = addResult([], PRESETS[0], result, 1);
    list = addResult(list, PRESETS[1], result, 2);
    list = addResult(list, PRESETS[0], result, 3);
    expect(list.map((e) => e.scenario.name)).toEqual(['Morning rush', 'Quiet night']);
  });

  it('keeps a limited number', () => {
    let list = addResult([], PRESETS[0], result, 0);
    for (let i = 1; i <= HISTORY_LIMIT + 5; i++) {
      list = addResult(list, { ...PRESETS[0], pedsPerHour: i }, result, i);
    }
    expect(list).toHaveLength(HISTORY_LIMIT);
  });

  it('summarises each signal across all saved results', () => {
    let list = addResult([], PRESETS[0], result, 1);
    list = addResult(list, PRESETS[2], result, 2);
    const s = summarize(list);
    expect(s.count).toBe(2);
    expect(s.smart.avgWait).toBeCloseTo(result.smart.avgWait!);
    expect(s.fixed.avgWait).toBeCloseTo(result.fixed.avgWait!);
    expect(summarize([]).smart.avgWait).toBeNull();
  });

  it('survives being stored as text and rejects damaged entries', () => {
    const [entry] = addResult([], PRESETS[0], result, 1);
    expect(isSavedResult(JSON.parse(JSON.stringify(entry)))).toBe(true);
    for (const bad of [null, {}, { ...entry, result: {} }, { ...entry, scenario: { name: 'x' } }]) {
      expect(isSavedResult(bad)).toBe(false);
    }
  });
});
