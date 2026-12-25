import { RULES } from '../sim/engine';
import { DIRS, axisOf } from '../sim/types';
import type { Dir, SimState } from '../sim/types';

const MAX_CARS = 7;
/** Each approach is drawn as the north one, rotated around the centre (150, 150). */
const ANGLE: Record<Dir, number> = { N: 0, E: 90, S: 180, W: 270 };
const NAME_AT: Record<Dir, [number, number]> = { N: [205, 16], S: [95, 292], E: [284, 208], W: [16, 98] };
const COUNT_AT: Record<Dir, [number, number]> = { N: [84, 22], S: [216, 284], E: [262, 98], W: [38, 208] };
const LIGHT = { green: '#2ecc71', yellow: '#f4c20d', red: '#e5484d' };

function lightFor(s: SimState, d: Dir) {
  if (s.signal.axis !== axisOf(d) || s.signal.stage === 'allRed') return 'red';
  return s.signal.stage;
}

function Approach({ s, dir, duration, playing }: { s: SimState; dir: Dir; duration: number; playing: boolean }) {
  const queue = s.queues[dir].length;
  const emergency = s.emergencies.some((e) => e.dir === dir);
  const light = lightFor(s, dir);
  const offset = emergency ? 1 : 0;
  return (
    <g transform={`rotate(${ANGLE[dir]} 150 150)`}>
      {Array.from({ length: Math.min(queue, MAX_CARS) }, (_, i) => (
        <rect key={i} x={122} y={86 - (i + offset) * 13} width={16} height={10} rx={3} fill="#7fc4ee" />
      ))}
      {emergency && (
        <g className="flash">
          <rect x={120} y={82} width={20} height={16} rx={3} fill="#fff" stroke="#e5484d" strokeWidth={2} />
          <path d="M130 85v10M125 90h10" stroke="#e5484d" strokeWidth={3} />
        </g>
      )}
      {light === 'green' && queue > 0 && !emergency && (
        <rect
          className="drive" x={122} y={104} width={16} height={10} rx={3} fill="#7fc4ee"
          style={{ animationDuration: `${duration}s`, animationPlayState: playing ? 'running' : 'paused' }}
        />
      )}
      <rect x={111} y={101} width={38} height={3} fill="#fff" />
      <circle cx={99} cy={99} r={8} fill={LIGHT[light]} stroke="#222" strokeWidth={2} />
    </g>
  );
}

export function Intersection({ state: s, label, speed, playing }: {
  state: SimState; label: string; speed: number; playing: boolean;
}) {
  const nsWalk = s.peds.NS.walkLeft;
  const ewWalk = s.peds.EW.walkLeft;
  const duration = Math.max(0.4, RULES.secondsPerCar / speed);
  return (
    <svg viewBox="0 0 300 300" width="100%" role="img" aria-label={`${label}: live intersection`}>
      <rect width={300} height={300} rx={10} fill="#dfe8dc" />
      <path d="M110 0h80v300h-80zM0 110h300v80H0z" fill="#4a5058" />
      <path d="M150 0v100M150 200v100M0 150h100M200 150h100" stroke="#e9c84a" strokeWidth={1.5} strokeDasharray="8 6" />
      {/* Crosswalks: the top and bottom ones cross the north-south road. */}
      {[105, 195].map((y) => (
        <path key={y} d={`M112 ${y}h76`} stroke={nsWalk ? '#2ecc71' : '#aab'} strokeWidth={6} strokeDasharray="4 5" />
      ))}
      {[105, 195].map((x) => (
        <path key={x} d={`M${x} 112v76`} stroke={ewWalk ? '#2ecc71' : '#aab'} strokeWidth={6} strokeDasharray="4 5" />
      ))}
      {DIRS.map((d) => (
        <Approach key={d} s={s} dir={d} duration={duration} playing={playing} />
      ))}
      {DIRS.map((d) => (
        <g key={d} fontSize={13} fontWeight={700} fill="#1c2b36" textAnchor="middle">
          <text x={NAME_AT[d][0]} y={NAME_AT[d][1]}>{d}</text>
          <text x={COUNT_AT[d][0]} y={COUNT_AT[d][1]}>{s.queues[d].length} {s.queues[d].length === 1 ? 'car' : 'cars'}</text>
        </g>
      ))}
      {([['NS', 248, 48], ['EW', 52, 248]] as const).map(([road, x, y]) => {
        const p = s.peds[road];
        if (!p.walkLeft && p.waitingSince === null) return null;
        return (
          <g key={road} textAnchor="middle" fontSize={11} fill="#1c2b36">
            <rect x={x - 46} y={y - 16} width={92} height={36} rx={6} fill={p.walkLeft ? '#c6f0d5' : '#fff1c2'} />
            <text x={x} y={y - 2} fontWeight={700}>🚶 {p.walkLeft ? `Walk ${p.walkLeft}s` : 'Waiting'}</text>
            <text x={x} y={y + 13}>cross {road === 'NS' ? 'N–S' : 'E–W'} road</text>
          </g>
        );
      })}
    </svg>
  );
}
