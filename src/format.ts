export const seconds = (v: number | null) => (v === null ? '–' : `${Math.round(v)} s`);
export const count = (v: number) => (Number.isInteger(v) || v >= 10 ? String(Math.round(v)) : v.toFixed(1));
export const clock = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
