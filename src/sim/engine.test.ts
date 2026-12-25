import { describe, expect, it } from 'vitest';
import { runBenchmark, simulate } from './benchmark';
import { fixedController, smartController } from './controllers';
import { RULES, createState, step } from './engine';
import { generateArrivals } from './random';
import { PRESETS } from './scenarios';
import { AXES, DIRS, axisOf, other } from './types';
import type { Controller, Scenario } from './types';
import { emergencyStatus } from './status';
import { validateField } from './validation';

const heavy: Scenario = {
  name: 'stress', rates: { N: 900, S: 100, E: 1200, W: 50 }, pedsPerHour: 600, emergenciesPerHour: 0,
};
const scenarios = [...PRESETS, heavy, { ...PRESETS[2], emergenciesPerHour: 60 }];

function checkSafety(sc: Scenario, c: Controller, seed: number) {
  let s = createState();
  for (const events of generateArrivals(sc, seed, 3600)) {
    const prev = s;
    s = step(s, events, c);
    const a = prev.signal;
    const b = s.signal;
    if (a.stage !== b.stage) {
      const expected = { green: 'yellow', yellow: 'allRed', allRed: 'green' }[a.stage];
      expect(b.stage).toBe(expected);
      const lasted = { green: RULES.minGreen, yellow: RULES.yellow, allRed: RULES.allRed }[a.stage];
      expect(a.elapsed).toBeGreaterThanOrEqual(lasted);
    }
    for (const road of AXES) {
      // A road being crossed is red for the whole crossing, including its last second.
      if (prev.peds[road].walkLeft > 0 || s.peds[road].walkLeft > 0) {
        expect(b.stage).toBe('green');
        expect(b.axis).toBe(other(road));
      }
    }
    if (sc.emergenciesPerHour === 0) {
      for (const d of DIRS) {
        const since = s.redSince[d];
        if (since !== null && !(b.stage === 'green' && b.axis === axisOf(d))) {
          expect(s.t - since).toBeLessThanOrEqual(RULES.maxRedWait);
        }
      }
    }
  }
}

describe('safety rules', () => {
  for (const c of [fixedController, smartController]) {
    it(`${c.name} keeps timings, crossings and the 90 second limit`, () => {
      scenarios.forEach((sc) => [1, 2].forEach((seed) => checkSafety(sc, c, seed)));
    }, 60000);
  }
});

describe('traffic', () => {
  it('releases 15 cars in a 30 second green', () => {
    let s = createState();
    s.queues.N = Array(40).fill(0);
    for (let i = 0; i < 30; i++) s = step(s, [], fixedController);
    expect(s.queues.N.length).toBe(25);
  });

  it('gets an ambulance through within the safety timings', () => {
    let s = createState();
    s = step(s, [{ t: 0, kind: 'emergency', dir: 'E' }], smartController);
    for (let i = 0; i < 20; i++) s = step(s, [], smartController);
    expect(s.totals.emergencyServed).toBe(1);
    expect(s.totals.emergencyMaxDelay).toBeLessThanOrEqual(15);
  });

  it('does not let newer ambulances keep an older one waiting', () => {
    let s = createState();
    s = step(s, [{ t: 0, kind: 'emergency', dir: 'E' }], smartController);
    for (let i = 1; i < 30; i++) {
      s = step(s, i % 2 === 0 ? [{ t: i, kind: 'emergency', dir: 'N' }] : [], smartController);
    }
    expect(s.emergencies.some((e) => e.dir === 'E')).toBe(false);
  });

  it('lets the fixed signal start a walk mid-green only if it can finish in time', () => {
    const pressAt = (second: number) => {
      let s = createState();
      s.signal.axis = 'EW';
      for (let i = 0; i < second; i++) s = step(s, [], fixedController);
      return step(s, [{ t: second, kind: 'ped', road: 'NS' }], fixedController).peds.NS;
    };
    expect(pressAt(15).walkLeft).toBeGreaterThan(0);
    expect(pressAt(16).waitingSince).not.toBeNull();
  });

  it('does not carry ambulance progress over to a later green', () => {
    let s = createState();
    for (let i = 0; i < 29; i++) s = step(s, [], fixedController);
    s = step(s, [{ t: 29, kind: 'emergency', dir: 'N' }], fixedController); // 1 s of green left
    while (!(s.signal.stage === 'green' && s.signal.axis === 'NS' && s.signal.elapsed === 1)) {
      s = step(s, [], fixedController);
    }
    expect(s.emergencies).toHaveLength(1);
    expect(step(s, [], fixedController).emergencies).toHaveLength(0);
  });

  it('says why an ambulance is still waiting', () => {
    const s = step(createState(), [{ t: 0, kind: 'emergency', dir: 'E' }], smartController);
    expect(emergencyStatus(s, smartController)).toBe('Ambulance from East: finishing the 10 s minimum green');
    expect(emergencyStatus(s, fixedController)).toContain('no priority');
    expect(emergencyStatus(createState(), smartController)).toBeNull();
  });

  it('gives identical traffic for the same seed', () => {
    expect(generateArrivals(PRESETS[0], 7, 600)).toEqual(generateArrivals(PRESETS[0], 7, 600));
  });

  it('handles an empty road without NaN', () => {
    const none: Scenario = { name: 'none', rates: { N: 0, S: 0, E: 0, W: 0 }, pedsPerHour: 0, emergenciesPerHour: 0 };
    expect(runBenchmark(none, 2, 300).reduction).toBeNull();
    const stats = simulate(generateArrivals(none, 1, 300), smartController);
    expect(stats.avgWait).toBeNull();
    expect(stats.avgQueue).toBe(0);
  });

  it('smart signal reduces car waiting in all three city scenarios', () => {
    PRESETS.forEach((sc) => expect(runBenchmark(sc, 5).reduction!.average).toBeGreaterThan(20));
  }, 30000);
});

describe('form validation', () => {
  it('rejects empty, negative, fractional and oversized values', () => {
    for (const bad of ['', '-1', '2.5', '5000', 'abc']) expect(validateField('N', bad)).not.toBeNull();
    expect(validateField('N', '0')).toBeNull();
  });
});
