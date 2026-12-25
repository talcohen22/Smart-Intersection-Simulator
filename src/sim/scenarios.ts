import type { Scenario } from './types';

const make = (name: string, N: number, S: number, E: number, W: number): Scenario => ({
  name, rates: { N, S, E, W }, pedsPerHour: 30, emergenciesPerHour: 4,
});

export const PRESETS: Scenario[] = [
  make('Morning rush', 700, 650, 200, 150),
  make('Quiet night', 60, 40, 50, 30),
  make('Event ending', 500, 450, 600, 900),
];

/** Custom conditions are named by their numbers, so two of them never look alike. */
export function displayName(s: Scenario): string {
  if (s.name !== 'Custom') return s.name;
  const { N, S, E, W } = s.rates;
  const usual = PRESETS[0];
  const extras = [
    s.pedsPerHour !== usual.pedsPerHour && `${s.pedsPerHour} pedestrians`,
    s.emergenciesPerHour !== usual.emergenciesPerHour && `${s.emergenciesPerHour} emergency vehicles`,
  ].filter(Boolean);
  return [`Custom: N ${N}`, `S ${S}`, `E ${E}`, `W ${W}`, ...extras].join(' · ');
}

export const LIMITS = { rate: 1800, pedsPerHour: 600, emergenciesPerHour: 60 };
