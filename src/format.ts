export const seconds = (v: number | null) => (v === null ? '–' : `${Math.round(v)} s`);
export const count = (v: number) => (v > 0 && v < 10 ? v.toFixed(1) : String(Math.round(v)));
export const clock = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
