import { describe, expect, it } from 'vitest';
import { MAX_CRITICAL_FLOW, overload } from './capacity';
import { PRESETS, displayName } from './scenarios';

const withRates = (N: number, S: number, E: number, W: number) => ({ ...PRESETS[0], name: 'Custom', rates: { N, S, E, W } });

describe('impossible traffic', () => {
  it('is not reported for the city scenarios', () => {
    PRESETS.forEach((p) => expect(overload(p)).toBeNull());
  });

  it('adds the busiest lane of each pair', () => {
    expect(MAX_CRITICAL_FLOW).toBe(1694);
    expect(overload(withRates(100, 910, 100, 900))).toEqual({ lanes: ['S', 'W'], flow: 1810 });
  });
});

describe('scenario names', () => {
  it('tells custom conditions apart', () => {
    expect(displayName(PRESETS[1])).toBe('Quiet night');
    expect(displayName(withRates(1, 2, 3, 4))).toBe('Custom: N 1 · S 2 · E 3 · W 4');
    expect(displayName({ ...withRates(1, 2, 3, 4), pedsPerHour: 90 })).toContain('90 pedestrians');
  });
});
