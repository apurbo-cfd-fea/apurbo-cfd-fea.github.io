import { ease } from '../useCanvasScene';
import { arrow, clamp, glow, hatch, ink, mesh, trace, warm, WIDTH, type Point, type Visual } from './kit';

const SURFACE = 214;
const HALF = 82;
const HEIGHT = 92;
const PLATE = { left: 60, right: WIDTH - 60, depth: 58 };
const RANGE = 158;

/**
 * Block sliding on a fixed plate. A stiff block presses hardest at its edges, and friction
 * tips the pressure toward the leading one.
 */
export function createFrictionalContact(): Visual {
  let position = 40;
  let speed = 60;
  let clock = 0.3;
  /** Frictional heat left on the plate, one value per 10 units. */
  const heat = new Float32Array(53).fill(0);

  return ({ c, t, dt, on, x: pointer, line, label }) => {
    clock += dt * (1 - clamp(on));
    const goal =
      on > 0.05
        ? clamp(pointer - WIDTH / 2, -RANGE, RANGE) * on + RANGE * 0.9 * Math.sin(clock * 0.95) * (1 - on)
        : RANGE * 0.9 * Math.sin(clock * 0.95);
    const before = position;
    position = ease(position, goal, dt, 5);
    if (dt) speed = ease(speed, (position - before) / dt, dt, 14);

    const way = clamp(speed / 26, -1, 1);
    const rush = clamp(Math.abs(speed) / (on > 0.3 ? 260 : 170));
    const middle = WIDTH / 2 + position;

    /** Contact pressure across the footprint, u from -1 to 1. */
    const pressure = (u: number) => (0.34 / Math.sqrt(1.045 - u * u)) * (1 + 0.42 * way * u);

    // Plate mesh: the pressure spreads and fades with depth.
    const [columns, rows] = [40, 5];
    const cell = (PLATE.right - PLATE.left) / columns;
    for (let j = 0; j < rows; j++) {
      const depth = ((j + 0.5) / rows) * PLATE.depth;
      for (let i = 0; i < columns; i++) {
        const x = PLATE.left + (i + 0.5) * cell;
        let stress = 0;
        for (let k = -4; k <= 4; k++) {
          const u = k / 4.2;
          const dx = x - (middle + u * HALF) + way * depth * 0.35;
          stress += (pressure(u) * depth ** 1.5) / (dx * dx + depth * depth) ** 1.25;
        }
        const trail = j ? 0 : 0.35 * heat[Math.round((x - PLATE.left) / 10)];
        c.fillStyle = warm(stress * (1.15 + 0.35 * rush) * 3.4 + trail);
        c.fillRect(PLATE.left + i * cell, SURFACE + (j * PLATE.depth) / rows, cell + 0.5, PLATE.depth / rows + 0.5);
      }
    }
    line(0.7);
    c.strokeStyle = mesh(0.6);
    c.beginPath();
    for (let i = 1; i < columns; i++) trace(c, [[PLATE.left + i * cell, SURFACE], [PLATE.left + i * cell, SURFACE + PLATE.depth]]);
    for (let j = 1; j < rows; j++) {
      const y = SURFACE + (j * PLATE.depth) / rows;
      trace(c, [[PLATE.left, y], [PLATE.right, y]]);
    }
    c.stroke();
    line(1.3);
    c.strokeStyle = ink('soft', 0.9);
    c.strokeRect(PLATE.left, SURFACE, PLATE.right - PLATE.left, PLATE.depth);
    line(1);
    c.strokeStyle = ink('mid', 0.9);
    hatch(c, PLATE.left, SURFACE + PLATE.depth, PLATE.right, SURFACE + PLATE.depth, 0, 11, 13);

    // Block mesh, sheared slightly by the friction at its base.
    const lean = way * 5;
    const node = (u: number, v: number): Point => [middle + u * HALF + lean * v, SURFACE - 1 - v * HEIGHT];
    const [nx, ny] = [14, 7];
    for (let j = 0; j < ny; j++) {
      const v = (j + 0.5) / ny;
      for (let i = 0; i < nx; i++) {
        const u = ((i + 0.5) / nx) * 2 - 1;
        c.fillStyle = warm(0.14 + (pressure(u) * (0.8 + 0.4 * rush) - 0.14) * Math.exp(-v * 4.2));
        c.beginPath();
        const [u0, u1] = [(i / nx) * 2 - 1, ((i + 1) / nx) * 2 - 1];
        trace(c, [node(u0, j / ny), node(u1, j / ny), node(u1, (j + 1) / ny), node(u0, (j + 1) / ny)], true);
        c.fill();
      }
    }
    line(0.7);
    c.strokeStyle = mesh(0.6);
    c.beginPath();
    for (let i = 1; i < nx; i++) trace(c, [node((i / nx) * 2 - 1, 0), node((i / nx) * 2 - 1, 1)]);
    for (let j = 1; j < ny; j++) trace(c, [node(-1, j / ny), node(1, j / ny)]);
    c.stroke();
    line(1.5);
    c.strokeStyle = ink('pale', 0.85);
    c.beginPath();
    trace(c, [node(-1, 0), node(1, 0), node(1, 1), node(-1, 1)], true);
    c.stroke();

    // Heat left behind, then the contact seam with one pressure spike per node.
    for (let i = 0; i < heat.length; i++) {
      const under = Math.abs(PLATE.left + i * 10 - middle) < HALF;
      heat[i] = ease(heat[i], under ? rush : 0, dt, under ? 6 : 0.9);
      if (heat[i] > 0.02 && !under) {
        c.fillStyle = ink('heat', heat[i] * 0.75);
        c.fillRect(PLATE.left + i * 10 - 5, SURFACE - 1, 10, 2);
      }
    }
    const strength = 0.62 + 0.38 * rush;
    const spikes: Point[] = [];
    line(1.5);
    c.strokeStyle = ink('heat', strength);
    c.beginPath();
    for (let i = 0; i <= 18; i++) {
      const u = (i / 18) * 2 - 1;
      const flicker = 1 + 0.07 * Math.sin(t * 9 + i * 1.9) * rush;
      const y = SURFACE + pressure(u) * 34 * flicker;
      spikes.push([middle + u * HALF, y]);
      trace(c, [[middle + u * HALF, SURFACE], [middle + u * HALF, y]]);
    }
    c.stroke();
    line(1.2);
    c.strokeStyle = ink('core', strength);
    c.beginPath();
    trace(c, spikes);
    c.stroke();
    line(2.4);
    c.strokeStyle = ink('heat', strength);
    c.beginPath();
    trace(c, [[middle - HALF, SURFACE], [middle + HALF, SURFACE]]);
    c.stroke();
    glow(c, middle + way * HALF, SURFACE, 34 + 26 * rush, 0.3 + 0.5 * rush);
    glow(c, middle - way * HALF, SURFACE, 26, 0.25 * Math.abs(way) + 0.12);

    // Friction always points against the sliding.
    if (Math.abs(way) > 0.08) {
      line(1.5);
      for (const u of [-0.62, -0.2, 0.22, 0.64]) {
        const x = middle + u * HALF;
        const reach = way * (8 + 10 * rush);
        arrow(c, x + reach, SURFACE - 11, x - reach, SURFACE - 11, ink('core', 0.35 + 0.6 * Math.abs(way)), 7);
      }
    }

    // Normal force and traction.
    line(2);
    const top = SURFACE - HEIGHT - 6;
    arrow(c, middle + lean, top - 48, middle + lean, top, ink('pale', 0.95), 9);
    label('N', middle + lean + 12, top - 38, { tone: 'pale', size: 12 });
    if (Math.abs(way) > 0.08) {
      const side = middle - way * (HALF + 6) + lean * 0.5;
      const length = Math.sign(way) * (22 + 26 * rush) * Math.min(1, Math.abs(way) + 0.2);
      const y = SURFACE - HEIGHT * 0.55;
      arrow(c, side - length, y, side, y, ink('heat', 0.4 + 0.6 * Math.abs(way)), 9);
      label('F', side - length - Math.sign(way) * 10, y, { tone: 'heat', align: 'center', size: 12 });
    }
  };
}
