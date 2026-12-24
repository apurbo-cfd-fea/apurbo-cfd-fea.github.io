/**
 * Hero backdrop: flow around the photo frame, solved rather than drawn.
 * Each line is a constant value of the stream function of a cylinder (radius = 1)
 *     psi = y * (1 - 1 / (x^2 + y^2))
 * and the photo sits inside the cylinder, so the flow parts around it. Bright streaks ride
 * the lines at the local speed: slow in front of the frame, twice the free stream above and
 * below it. Past the frame the lines grow unsteady, as a wake turning turbulent does.
 */
import { useRef } from 'react';
import { PHYSICS } from './motion/physicsConfig';
import { smoothstep, useCanvasScene, type Scene } from './motion/useCanvasScene';

const { enabled, speed, turbulence, streaks: streaksPerLine, streakLength } = PHYSICS.heroFlow;

/** Cylinder radius as a share of the frame's side: just outside its rounded corners (0.57). */
const RADIUS = 0.67;
/** Canvas height as a share of the frame's side. */
const HEIGHT = 2.7;

/** Distance between two points along a line, in radii. */
const STEP = 0.025;
/** Stream values of the lines on each side of the centre. */
const LANES = Array.from({ length: 12 }, (_, i) => 0.04 + i * 0.2);

/** Heights are looked up in a table over sqrt(psi), which stays smooth down to the body. */
const ROOT_STEP = 0.0125;
const ROOTS = 136;

/** Streaks travel at least this far each side, in radii, so they do not crowd on phones. */
const MIN_RUN = 3.4;

/** Unsteady part: wave number, share of the amplitude, phase shift per line, phase. */
const WAVES = [
  [1.7, 0.5, 0.35, 0],
  [3.3, 0.32, -0.5, 1.9],
  [6.1, 0.18, 0.8, 4.2],
] as const;
/** Disturbances drift a little slower than the free stream. */
const DRIFT = 0.8;

function heightOnStreamline(x: number, psi: number): number {
  let low = Math.max(psi, Math.sqrt(Math.max(0, 1 - x * x)));
  let high = psi + 1;
  for (let i = 0; i < 26; i++) {
    const y = (low + high) / 2;
    if (y * (1 - 1 / (x * x + y * y)) < psi) low = y;
    else high = y;
  }
  return (low + high) / 2;
}

/** One table column per point along a line. The flow is symmetric, so x and -x share one. */
const columns: Float32Array[] = [];
function column(index: number): Float32Array {
  const key = Math.abs(index);
  return (columns[key] ??= Float32Array.from({ length: ROOTS + 1 }, (_, i) =>
    heightOnStreamline(key * STEP, (i * ROOT_STEP) ** 2),
  ));
}

function createFlow(): Scene {
  let time = 0;
  let calm = false;
  const streaks = LANES.flatMap((_, lane) =>
    [-1, 1].flatMap((side) =>
      Array.from({ length: streaksPerLine }, (_, i) => ({
        lane,
        side,
        // Golden-ratio spacing: even cover without a visible pattern. From -1 to 1.
        start: ((i / streaksPerLine + lane * 0.618 + (side > 0 ? 0.31 : 0)) % 1) * 2 - 1,
        x: Number.NaN,
      })),
    ),
  );

  /** Height of a line above (side -1) or below (side 1) the centre, disturbances included. */
  const waveY = (index: number, lane: number, side: number) => {
    const x = index * STEP;
    const psi = LANES[lane];
    let wave = 0;
    if (!calm) {
      for (const [k, share, shift, phase] of WAVES) {
        wave += share * Math.sin(k * (x - time * DRIFT) + shift * lane + phase + side * 0.9);
      }
      // Steady upstream, stirred over the frame, liveliest behind it. The line next to the body holds on.
      wave *= turbulence * (0.12 + 0.88 * smoothstep(-1.9, 1.5, x)) * Math.min(1, 0.25 + psi * 1.5);
    }
    const root = Math.min(ROOTS - 0.001, Math.sqrt(Math.max(0.012, psi + wave)) / ROOT_STEP);
    const cell = Math.floor(root);
    const heights = column(index);
    let y = side * (heights[cell] + (heights[cell + 1] - heights[cell]) * (root - cell));
    if (!calm && x > 1) {
      // The whole wake swings from side to side.
      y += turbulence * 1.1 * smoothstep(1, 2.6, x) * Math.sin(2.1 * (x - time * DRIFT));
    }
    return y;
  };

  /** Every line's height at every point, worked out once per frame. Two rows per lane: above, below. */
  let rows: Float32Array[] = [];
  const row = (lane: number, side: number) => rows[lane * 2 + (side > 0 ? 1 : 0)];
  const settleLines = (last: number) => {
    const points = 2 * last + 1;
    if (rows[0]?.length !== points) rows = Array.from({ length: LANES.length * 2 }, () => new Float32Array(points));
    for (let lane = 0; lane < LANES.length; lane++) {
      for (let side = -1; side <= 1; side += 2) {
        const heights = row(lane, side);
        for (let i = 0; i < points; i++) heights[i] = waveY(i - last, lane, side);
      }
    }
  };

  return ({ paint, width, height, dt, still, tone }) => {
    calm = still || !enabled;
    time += dt * speed;
    const unit = (height / HEIGHT) * RADIUS;
    const last = Math.ceil(width / 2 / unit / STEP);
    const span = last * STEP;
    const run = Math.max(span, MIN_RUN);
    const top = height / 2 / unit + 0.3;
    settleLines(last);
    /** Height of a line at any point, between the stored ones. */
    const lineY = (point: number, heights: Float32Array) => {
      const at = Math.max(0, Math.min(2 * last - 0.001, point + last));
      const cell = Math.floor(at);
      return heights[cell] + (heights[cell + 1] - heights[cell]) * (at - cell);
    };

    paint.translate(width / 2, height / 2);
    paint.lineJoin = 'round';
    paint.lineCap = 'round';

    paint.beginPath();
    for (let lane = 0; lane < LANES.length; lane++) {
      if (heightOnStreamline(span, LANES[lane]) > top) break;
      for (let side = -1; side <= 1; side += 2) {
        const heights = row(lane, side);
        paint.moveTo(-last * STEP * unit, heights[0] * unit);
        for (let i = 1; i <= 2 * last; i++) paint.lineTo((i - last) * STEP * unit, heights[i] * unit);
      }
    }
    // Strong beside the frame, faint far away.
    const reach = 6.2 * unit;
    const ink = paint.createRadialGradient(0, 0, 0, 0, 0, reach);
    const base = calm ? 1 : 0.8;
    ink.addColorStop(0.16, `rgba(${tone.line}, ${0.95 * base})`);
    ink.addColorStop(0.3, `rgba(${tone.line}, ${0.42 * base})`);
    ink.addColorStop(0.55, `rgba(${tone.far}, 0.14)`);
    ink.addColorStop(1, `rgba(${tone.far}, 0.05)`);
    paint.strokeStyle = ink;
    paint.lineWidth = 1.25;
    paint.stroke();
    if (calm) return false;

    paint.strokeStyle = `rgb(${tone.pulse})`;
    for (const streak of streaks) {
      const { lane, side } = streak;
      if (Number.isNaN(streak.x)) streak.x = streak.start * run;
      const heights = row(lane, side);
      const y = lineY(streak.x / STEP, heights);
      const x2 = streak.x * streak.x;
      const r2 = Math.max(1, x2 + y * y);
      const along = Math.max(0.14, 1 - (x2 - y * y) / (r2 * r2));
      streak.x += along * speed * dt;
      const tail = streakLength * along * speed;
      if (streak.x - tail > run) streak.x -= 2 * run + tail;
      if (streak.x < -span || streak.x - tail > span || Math.abs(y) > top) continue;

      // Four strokes that brighten toward the head.
      const near = 1 - smoothstep(1.1, 3.6, Math.sqrt(r2));
      const head = streak.x / STEP;
      const length = tail / STEP;
      for (let part = 0; part < 4; part++) {
        const from = head - length * (1 - part / 4);
        const to = head - length * (1 - (part + 1) / 4);
        paint.beginPath();
        for (let i = from; ; i = Math.min(to, Math.floor(i) + 1)) {
          paint.lineTo(i * STEP * unit, lineY(i, heights) * unit);
          if (i >= to) break;
        }
        paint.globalAlpha = ((part + 1) / 4) ** 1.6 * (0.22 + 0.78 * near);
        paint.lineWidth = 1.1 + part * 0.25;
        paint.stroke();
      }
    }
    paint.globalAlpha = 1;
    return true;
  };
}

/**
 * Place inside the relatively positioned photo wrapper; it centres itself on the photo.
 * Beside the text it is only as wide as shows: from the fade in index.css to the right edge.
 */
export function Streamlines() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useCanvasScene(canvas, createFlow);
  return (
    <canvas
      ref={canvas}
      aria-hidden
      style={{ height: `${HEIGHT * 100}%` }}
      className="flow-lines pointer-events-none absolute top-1/2 left-1/2 w-screen max-w-none -translate-1/2 lg:w-[max(600px,100vw-720px)]"
    />
  );
}
