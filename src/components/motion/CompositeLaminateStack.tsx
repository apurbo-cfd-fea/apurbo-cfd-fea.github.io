import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { useRef, useState } from 'react';
import { PHYSICS } from './physicsConfig';

const { enabled, explodeGap, slide } = PHYSICS.laminate;

/** Top to bottom: a quasi-isotropic layup. */
const PLIES = [
  { tag: '0°', angle: 0 },
  { tag: '+45°', angle: 45 },
  { tag: '-45°', angle: -45 },
  { tag: '90°', angle: 90 },
];

/** Ply edge length in plan, thickness and closed spacing, in px. */
const SIDE = 104;
const THICK = 5;
const CLOSED_GAP = 8;
const COS30 = 0.866;

/** Plan coordinates, -1/2 to 1/2 of a side, to isometric screen coordinates. */
const iso = (a: number, b: number): [number, number] => [(a - b) * COS30, (a + b) / 2];
const at = ([x, y]: [number, number], drop = 0) => `${x.toFixed(1)} ${(y + drop).toFixed(1)}`;

const H = SIDE / 2;
const BACK = iso(-H, -H);
const RIGHT = iso(H, -H);
const FRONT = iso(H, H);
const LEFT = iso(-H, H);
const TOP_FACE = `M${at(BACK)}L${at(RIGHT)}L${at(FRONT)}L${at(LEFT)}Z`;
const EDGE = `M${at(LEFT)}L${at(FRONT)}L${at(RIGHT)}L${at(RIGHT, THICK)}L${at(FRONT, THICK)}L${at(LEFT, THICK)}Z`;

/** Parallel fibres at an angle, trimmed to the square ply. */
function fibres(degrees: number): string {
  const angle = (degrees * Math.PI) / 180;
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  let path = '';
  for (let offset = -SIDE; offset <= SIDE; offset += 7) {
    const [px, py] = [-dy * offset, dx * offset];
    let from = -SIDE;
    let to = SIDE;
    for (const [start, step] of [
      [px, dx],
      [py, dy],
    ]) {
      if (Math.abs(step) < 1e-6) {
        if (Math.abs(start) >= H) to = from;
        continue;
      }
      const [a, b] = [(-H - start) / step, (H - start) / step];
      from = Math.max(from, Math.min(a, b));
      to = Math.min(to, Math.max(a, b));
    }
    if (to - from > 2) {
      path += `M${at(iso(px + dx * from, py + dy * from))}L${at(iso(px + dx * to, py + dy * to))}`;
    }
  }
  return path;
}

const FIBRES = PLIES.map(({ angle }) => fibres(angle));
const OPEN_HEIGHT = 3 * (CLOSED_GAP + explodeGap) + SIDE + THICK;
const VIEW = { left: -98, width: 262, height: OPEN_HEIGHT + 12 };

/** Isometric laminate that opens into its layup as it crosses the screen. */
export function CompositeLaminateStack({ className = '' }: { className?: string }) {
  return enabled ? <Stack className={className} /> : null;
}

function Stack({ className }: { className: string }) {
  const figure = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: figure, offset: ['start end', 'end start'] });
  const opening = useTransform(scrollYProgress, [0.12, 0.42, 0.62, 0.92], [0, 1, 1, 0]);
  const sprung = useSpring(opening, { stiffness: 130, damping: 22 });

  return (
    <div ref={figure} className={className}>
      <svg
        role="img"
        aria-label="Four-ply composite laminate with fibres at 0, +45, -45 and 90 degrees"
        viewBox={`${VIEW.left} ${-VIEW.height / 2} ${VIEW.width} ${VIEW.height}`}
        className="h-auto w-full"
        fill="none"
        onPointerLeave={() => setActive(null)}
      >
        {/* Painted bottom ply first, so upper plies cover lower ones. */}
        {PLIES.map((ply, index) => ({ ...ply, index }))
          .reverse()
          .map(({ tag, index }) => (
            <Ply
              key={tag}
              tag={tag}
              index={index}
              opening={reduced ? undefined : sprung}
              state={active === null ? 'rest' : active === index ? 'lit' : 'dim'}
              onEnter={() => setActive(index)}
            />
          ))}
      </svg>
    </div>
  );
}

interface PlyProps {
  tag: string;
  index: number;
  /** 0 stacked, 1 exploded. Without it the ply stays exploded. */
  opening?: MotionValue<number>;
  state: 'rest' | 'lit' | 'dim';
  onEnter: () => void;
}

function Ply({ tag, index, opening, state, onEnter }: PlyProps) {
  const level = index - 1.5;
  const open = useSpring(1);
  const amount = opening ?? open;
  const y = useTransform(amount, (value) => level * (CLOSED_GAP + explodeGap * value));
  // A little sideways shear, as if the layup were being pulled apart by hand.
  const x = useTransform(amount, (value) => level * -5 * value);
  const lit = state === 'lit';

  return (
    // The hover target stays put; only the drawing inside slides, so it cannot flicker.
    <motion.g style={{ x, y }} onPointerEnter={onEnter}>
      <path d={TOP_FACE} fill="transparent" />
      <motion.g
        initial={false}
        animate={{ x: lit ? slide : 0, opacity: state === 'dim' ? 0.38 : 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      >
        <path d={EDGE} className="fill-raised stroke-line-strong" strokeWidth="0.8" />
        <path d={TOP_FACE} className="fill-surface stroke-line-strong" strokeWidth="1" />
        <path
          d={FIBRES[index]}
          strokeWidth={lit ? 1.5 : 1}
          className={`transition-[stroke,stroke-opacity] duration-300 ${
            lit ? 'stroke-flow' : index % 2 ? 'stroke-flow [stroke-opacity:0.38] in-data-[theme=light]:[stroke-opacity:0.7]' : 'stroke-quiet [stroke-opacity:0.8]'
          }`}
        />
        <motion.g style={{ opacity: amount }}>
          <path d={`M${at(RIGHT)}h14`} className="stroke-line-strong" strokeWidth="1" />
          <text
            x={RIGHT[0] + 19}
            y={RIGHT[1] + 4}
            className={`font-mono text-[12px] font-bold transition-[fill] duration-300 ${lit ? 'fill-flow' : 'fill-muted'}`}
          >
            {tag}
          </text>
        </motion.g>
      </motion.g>
    </motion.g>
  );
}
