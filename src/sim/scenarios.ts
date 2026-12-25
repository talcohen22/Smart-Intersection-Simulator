import type { Scenario } from './types';

const make = (name: string, N: number, S: number, E: number, W: number): Scenario => ({
  name, rates: { N, S, E, W }, pedsPerHour: 30, emergenciesPerHour: 4,
});

export const PRESETS: Scenario[] = [
  make('Morning rush', 700, 650, 200, 150),
  make('Quiet night', 60, 40, 50, 30),
  make('Event ending', 500, 450, 600, 900),
];

export const LIMITS = { rate: 1800, pedsPerHour: 600, emergenciesPerHour: 60 };
