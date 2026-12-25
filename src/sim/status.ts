import { RULES } from './engine';
import { AXES, axisOf } from './types';
import type { Controller, Dir, SimState } from './types';

const FROM: Record<Dir, string> = { N: 'North', S: 'South', E: 'East', W: 'West' };

/** What the signal is doing about the longest-waiting ambulance, in plain words. */
export function emergencyStatus(s: SimState, c: Controller): string | null {
  const first = s.emergencies[0];
  if (!first) return null;
  const say = (what: string) => `Ambulance from ${FROM[first.dir]}: ${what}`;
  const { axis, stage, elapsed } = s.signal;
  if (stage === 'green' && axis === axisOf(first.dir)) return say('passing on green');
  if (!c.preemptsEmergencies) return say('waiting for the timer (no priority)');
  if (stage !== 'green') return say('changing lights');
  if (AXES.some((road) => s.peds[road].walkLeft > 0)) return say('waiting for pedestrians to finish crossing');
  if (elapsed < RULES.minGreen) return say(`finishing the ${RULES.minGreen} s minimum green`);
  return say('changing lights');
}
