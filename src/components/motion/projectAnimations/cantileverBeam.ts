import { ease, smoothstep } from '../useCanvasScene';
import { arrow, clamp, glow, hatch, ink, mesh, solid, trace, trim, warm, type Point, type Visual } from './kit';

const [ROOT, TOP] = [84, 100];
const LENGTH = 340;
const DEPTH = 46;
const [NX, NY] = [34, 6];
/** Curvature at first yield, per unit length. */
const YIELD = 0.0019;
/** Largest load, relative to first yield. A rectangular section collapses at 1.5. */
const LIMIT = 1.43;

/** Moment-curvature law of a rectangular elastic, perfectly plastic section. */
const curvature = (moment: number) => (moment <= 1 ? moment : 1 / Math.sqrt(3 - 2 * moment));

/** Curvature at `s` after loading to `peak` and unloading elastically to `load`. */
const bend = (s: number, load: number, peak: number) => {
  const arm = 1 - s / LENGTH;
  return YIELD * (curvature(peak * arm) - (peak - load) * arm);
};

/** Tip deflection, integrated along the beam. */
function deflection(load: number, peak: number) {
  let [angle, y] = [0, 0];
  const step = LENGTH / NX;
  for (let i = 0; i < NX; i++) {
    angle += bend((i + 0.5) * step, load, peak) * step;
    y += Math.sin(angle) * step;
  }
  return y;
}

const CURVE = Array.from({ length: 41 }, (_, i) => {
  const load = (i / 40) * LIMIT;
  return [deflection(load, load), load] as const;
});
const WORST = CURVE[40][0];

/** Loading past first yield: a plastic hinge grows at the root and the P-δ curve bends over. */
export function createCantileverBeam(): Visual {
  let load = 1.3;
  let peak = 1.3;
  let clock = 2.9;
  let path: [number, number][] = CURVE.slice(0, 37).map(([d, p]) => [d, p]);

  return ({ c, dt, on, y: pointer, line, label }) => {
    const before = load;
    if (on > 0.5) {
      load = ease(load, clamp((pointer - 60) / 230) * LIMIT, dt, 7);
      // A used specimen would keep its set; let it recover slowly so it can be explored again.
      peak = Math.max(load, ease(peak, load, dt, 0.7));
      clock = -1;
    } else {
      if (clock < 0) clock = load / LIMIT < 0.98 ? inverseRamp(load / LIMIT) : 3.4;
      clock += dt;
      if (clock < 3.4) load = LIMIT * smoothstep(0, 3.4, clock);
      else if (clock < 4) load = LIMIT;
      else if (clock < 5.4) load = LIMIT * (1 - smoothstep(4, 5.4, clock));
      else load = 0;
      peak = Math.max(peak, load);
      // Between cycles the set fades: the next, fresh specimen.
      if (clock > 5.7 || (clock < 3.4 && peak > load + 0.001)) peak = ease(peak, load, dt, 6);
      if (clock > 6.5) {
        clock = 0;
        path = [];
      }
    }
    const tip = deflection(load, peak);
    if (dt && Math.abs(load - before) > 0.0005) {
      path.push([tip, load]);
      if (path.length > 420) path.shift();
    }

    // Fixed wall.
    c.fillStyle = solid('wall');
    c.fillRect(ROOT - 26, TOP - 46, 26, DEPTH + 118);
    line(1.2);
    c.strokeStyle = ink('soft', 0.85);
    hatch(c, ROOT, TOP - 46, ROOT, TOP + DEPTH + 72, -18, 0, 12);

    const centre: { x: number; y: number; angle: number }[] = [{ x: ROOT, y: TOP + DEPTH / 2, angle: 0 }];
    const step = LENGTH / NX;
    for (let i = 0; i < NX; i++) {
      const last = centre[i];
      const angle = last.angle + bend((i + 0.5) * step, load, peak) * step;
      const mean = (last.angle + angle) / 2;
      centre.push({ x: last.x + Math.cos(mean) * step, y: last.y + Math.sin(mean) * step, angle });
    }
    const node = (i: number, j: number): Point => {
      const { x, y, angle } = centre[i];
      const offset = (j / NY - 0.5) * DEPTH;
      return [x - Math.sin(angle) * offset, y + Math.cos(angle) * offset];
    };

    // Undeformed outline.
    line(0.9);
    c.setLineDash([5, 5]);
    c.strokeStyle = ink('mid', 0.55);
    c.strokeRect(ROOT, TOP, LENGTH, DEPTH);
    c.setLineDash([]);

    const hinge = clamp((peak * 1 - 0.95) / 0.45) * clamp(load / 0.6);
    glow(c, ROOT + 14, TOP + DEPTH / 2, 86, 0.6 * hinge);

    for (let i = 0; i < NX; i++) {
      const arm = 1 - (i + 0.5) / NX;
      const moment = peak * arm;
      // Half height of the elastic core, relative to half the depth.
      const core = moment > 1 ? Math.sqrt(3 - 2 * moment) : 1;
      for (let j = 0; j < NY; j++) {
        const height = ((j + 0.5) / NY) * 2 - 1;
        const loaded = clamp((height / core) * Math.min(1, moment), -1, 1);
        const stress = Math.abs(loaded - (peak - load) * arm * height);
        c.fillStyle = warm(stress * 1.06);
        c.beginPath();
        trace(c, [node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1)], true);
        c.fill();
      }
    }
    line(0.75);
    c.strokeStyle = mesh(0.55);
    c.beginPath();
    for (let i = 0; i <= NX; i++) trace(c, [node(i, 0), node(i, NY)]);
    for (let j = 1; j < NY; j++) trace(c, centre.map((_, i) => node(i, j)));
    c.stroke();
    line(1.4);
    c.strokeStyle = ink('pale', 0.85);
    c.beginPath();
    trace(c, [...centre.map((_, i) => node(i, 0)), ...centre.map((_, i) => node(NX - i, NY))], true);
    c.stroke();

    const [lx, ly] = node(NX, 0);
    const length = 16 + 40 * (load / LIMIT);
    line(2);
    arrow(c, lx - 3, ly - 4 - length, lx - 3, ly - 4, ink('heat', 0.55 + 0.45 * (load / LIMIT)), 9);
    label('P', lx + 10, ly - length + 2, { tone: 'heat', size: 12 });

    // Load against tip deflection.
    const [gx, gy, gw, gh] = [452, 306, 134, 92];
    const at = (d: number, p: number): Point => [gx + (d / WORST) * gw * 0.94, gy - (p / LIMIT) * gh * 0.9];
    c.fillStyle = ink('bg', 0.82);
    c.fillRect(gx - 20, gy - gh - 14, gw + 34, gh + 34);
    line(1);
    c.strokeStyle = ink('mid', 0.9);
    c.beginPath();
    trace(c, [[gx, gy - gh - 4], [gx, gy], [gx + gw + 4, gy]]);
    c.stroke();
    c.setLineDash([3, 4]);
    c.strokeStyle = ink('soft', 0.5);
    c.beginPath();
    trace(c, CURVE.map(([d, p]) => at(d, p)));
    c.stroke();
    c.setLineDash([]);
    line(1.8);
    c.strokeStyle = ink('heat', 0.95);
    c.beginPath();
    trace(c, path.map(([d, p]) => at(d, p)));
    c.stroke();
    const [mx, my] = at(tip, load);
    glow(c, mx, my, 13, 0.7);
    c.fillStyle = ink('spark');
    c.beginPath();
    c.arc(mx, my, 3, 0, 7);
    c.fill();
    trim(c, line);
    label('P', gx - 11, gy - gh + 2, { align: 'center' });
    label('δ', gx + gw, gy + 11, { align: 'center' });
  };
}

/** Time on the loading ramp at which `share` of the load is reached. */
function inverseRamp(share: number) {
  let [low, high] = [0, 3.4];
  for (let i = 0; i < 18; i++) {
    const middle = (low + high) / 2;
    if (smoothstep(0, 3.4, middle) < share) low = middle;
    else high = middle;
  }
  return low;
}
