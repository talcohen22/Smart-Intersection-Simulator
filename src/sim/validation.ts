import { LIMITS } from './scenarios';
import { DIRS } from './types';
import type { Dir, Scenario } from './types';

export type Field = Dir | 'pedsPerHour' | 'emergenciesPerHour';
export type Draft = Record<Field, string>;

export const FIELDS: Field[] = [...DIRS, 'pedsPerHour', 'emergenciesPerHour'];
export const limitOf = (f: Field) =>
  f === 'pedsPerHour' || f === 'emergenciesPerHour' ? LIMITS[f] : LIMITS.rate;

export function toDraft(sc: Scenario): Draft {
  return {
    N: String(sc.rates.N), S: String(sc.rates.S), E: String(sc.rates.E), W: String(sc.rates.W),
    pedsPerHour: String(sc.pedsPerHour), emergenciesPerHour: String(sc.emergenciesPerHour),
  };
}

export function validateField(field: Field, raw: string): string | null {
  if (raw.trim() === '') return 'Enter a number (0 for none).';
  const n = Number(raw);
  if (!Number.isInteger(n)) return 'Use a whole number.';
  if (n < 0) return 'Cannot be negative.';
  if (n > limitOf(field)) return `Maximum is ${limitOf(field)} per hour.`;
  return null;
}

export const isValidDraft = (d: Draft) => FIELDS.every((f) => validateField(f, d[f]) === null);

export function fromDraft(d: Draft, name: string): Scenario {
  return {
    name,
    rates: { N: Number(d.N), S: Number(d.S), E: Number(d.E), W: Number(d.W) },
    pedsPerHour: Number(d.pedsPerHour),
    emergenciesPerHour: Number(d.emergenciesPerHour),
  };
}
