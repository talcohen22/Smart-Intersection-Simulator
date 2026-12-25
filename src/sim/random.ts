import { AXES, DIRS } from './types';
import type { Arrival, Scenario } from './types';

/** mulberry32: small seeded generator, so both signals get identical traffic. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random (Poisson) arrivals, grouped by the second in which they happen. */
export function generateArrivals(sc: Scenario, seed: number, duration: number): Arrival[][] {
  const bySecond: Arrival[][] = Array.from({ length: duration }, () => []);
  const stream = (index: number, perHour: number, make: (t: number) => Arrival) => {
    if (!(perHour > 0)) return;
    const random = seeded(seed * 31 + index);
    const gap = () => (-Math.log(1 - random()) * 3600) / perHour;
    for (let time = gap(); time < duration; time += gap()) {
      const t = Math.floor(time);
      bySecond[t].push(make(t));
    }
  };

  DIRS.forEach((dir, i) => stream(i, sc.rates[dir], (t) => ({ t, kind: 'car', dir })));
  AXES.forEach((road, i) => stream(4 + i, sc.pedsPerHour, (t) => ({ t, kind: 'ped', road })));
  // Each emergency vehicle comes from a random direction.
  DIRS.forEach((dir, i) => stream(6 + i, sc.emergenciesPerHour / 4, (t) => ({ t, kind: 'emergency', dir })));
  return bySecond;
}
