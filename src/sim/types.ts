export const DIRS = ['N', 'S', 'E', 'W'] as const;
export type Dir = (typeof DIRS)[number];
/** As a signal phase: the pair that is green. As a road: the road being crossed. */
export type Axis = 'NS' | 'EW';
export const AXES: Axis[] = ['NS', 'EW'];
export const axisOf = (d: Dir): Axis => (d === 'N' || d === 'S' ? 'NS' : 'EW');
export const other = (a: Axis): Axis => (a === 'NS' ? 'EW' : 'NS');

export interface Scenario {
  name: string;
  rates: Record<Dir, number>;
  pedsPerHour: number; // per road
  emergenciesPerHour: number;
}

export type Arrival =
  | { t: number; kind: 'car'; dir: Dir }
  | { t: number; kind: 'ped'; road: Axis }
  | { t: number; kind: 'emergency'; dir: Dir };

export interface Signal {
  axis: Axis;
  stage: 'green' | 'yellow' | 'allRed';
  elapsed: number;
}

export interface Ped {
  waitingSince: number | null;
  walkLeft: number;
}

export interface Emergency {
  dir: Dir;
  arrivedAt: number;
  served: number; // seconds of green received
}

export interface Totals {
  departed: number;
  departedWait: number;
  maxWait: number;
  queueSeconds: number;
  pedServed: number;
  pedWait: number;
  emergencyServed: number;
  emergencyDelay: number;
  emergencyMaxDelay: number;
}

export interface SimState {
  t: number;
  signal: Signal;
  queues: Record<Dir, number[]>; // arrival time of each waiting car
  redSince: Record<Dir, number | null>; // since when a waiting queue has had no green
  peds: Record<Axis, Ped>; // keyed by the road being crossed
  emergencies: Emergency[];
  totals: Totals;
}

export interface Controller {
  name: string;
  preemptsEmergencies: boolean;
  /** Set for a plain timer: a walk must finish within this green. */
  fixedGreen?: number;
  wantsSwitch: (s: SimState) => boolean;
}

export interface Stats {
  avgWait: number | null;
  maxWait: number;
  avgQueue: number;
  leftWaiting: number;
  pedAvgWait: number | null;
  emergencyAvgDelay: number | null;
  emergencyMaxDelay: number | null;
}
