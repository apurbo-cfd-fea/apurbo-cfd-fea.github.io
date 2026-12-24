import { canvasTheme } from '../canvasTheme';
import { ease } from '../useCanvasScene';
import { arrow, clamp, glow, ink, solid, trace, WIDTH, type Point, type Visual } from './kit';

const AXIS = 178;
/** Acme proportions: thread depth is half the pitch, with a 29° included angle. */
const PITCH = 46;
const MAJOR = 52;
const MINOR = MAJOR - PITCH / 2;
const FLAT = PITCH * 0.371;
const FLANK = PITCH * 0.129;
const [START, END] = [98, 542];
const HALF_NUT = 82;
const TRAVEL = 66;

/** Thread radius along the top edge, for a thread whose crest starts at `phase`. */
function radiusAt(x: number, phase: number) {
  const u = (((x - phase) % PITCH) + PITCH) % PITCH;
  if (u < FLAT) return MAJOR;
  if (u < FLAT + FLANK) return MAJOR - ((u - FLAT) / FLANK) * (MAJOR - MINOR);
  if (u < PITCH - FLANK) return MINOR;
  return MAJOR - ((PITCH - u) / FLANK) * (MAJOR - MINOR);
}

/** Corner points of the thread edge between two x positions. */
function profile(from: number, to: number, phase: number, extra: number): Point[] {
  const points: Point[] = [[from, radiusAt(from, phase) + extra]];
  for (let k = Math.floor((from - phase) / PITCH) - 1; phase + k * PITCH < to + PITCH; k++) {
    const crest = phase + k * PITCH;
    for (const [offset, radius] of [
      [0, MAJOR],
      [FLAT, MAJOR],
      [FLAT + FLANK, MINOR],
      [PITCH - FLANK, MINOR],
    ]) {
      const x = crest + offset;
      if (x > from && x < to) points.push([x, radius + extra]);
    }
  }
  points.push([to, radiusAt(to, phase) + extra]);
  return points;
}

/**
 * Screw turning in its bearings while the nut, held against rotation, is driven along it.
 * The nut moves one pitch per turn, so its thread always stays in mesh.
 */
export function createPowerScrew(): Visual {
  let nut = -22;
  let way = 1;
  let speed = 26;
  let flipped = false;

  return ({ c, t, dt, on, line, label }) => {
    if (on > 0.25 && !flipped) {
      way = -way;
      flipped = true;
    } else if (on < 0.1) flipped = false;
    if (nut > TRAVEL) way = -1;
    if (nut < -TRAVEL) way = 1;
    speed = ease(speed, way * (27 + 12 * on), dt, 3.2);
    nut += speed * dt;

    const middle = WIDTH / 2 + nut;
    const phase = middle;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
    const load = clamp(0.62 + 0.2 * pulse + 0.25 * on);

    // Shanks and end bearings.
    const steel = c.createLinearGradient(0, AXIS - MAJOR, 0, AXIS + MAJOR);
    [0, 0.32, 0.55, 1].forEach((at, i) => steel.addColorStop(at, canvasTheme.current.steel[i]));
    c.fillStyle = steel;
    c.fillRect(56, AXIS - 21, WIDTH - 112, 42);
    // A keyway shows the shaft turning.
    const turn = (nut / PITCH) * Math.PI * 2;
    if (Math.cos(turn) > 0) {
      c.fillStyle = ink('cut', 0.75 * Math.cos(turn));
      for (const x of [60, 558]) c.fillRect(x, AXIS + 21 * Math.sin(turn) - 2.5, 22, 5 * Math.cos(turn) + 0.5);
    }

    c.save();
    c.beginPath();
    c.rect(START, AXIS - MAJOR - 1, END - START, MAJOR * 2 + 2);
    c.clip();
    c.fillStyle = steel;
    c.fillRect(START, AXIS - MINOR, END - START, MINOR * 2);
    // Each turn of the thread crosses the front half a pitch further along.
    const helix = (x: number, radius: number, back = false): Point[] => {
      const points: Point[] = [];
      for (let i = 0; i <= 14; i++) {
        const angle = ((back ? 14 - i : i) / 14) * Math.PI;
        points.push([x + (PITCH / 2) * (angle / Math.PI), AXIS - radius * Math.cos(angle)]);
      }
      return points;
    };
    const strip = (x0: number, r0: number, x1: number, r1: number, fill: string | CanvasGradient) => {
      c.beginPath();
      trace(c, [...helix(x0, r0), ...helix(x1, r1, true)], true);
      c.fillStyle = fill;
      c.fill();
    };
    const edges = new Path2D();
    for (let k = Math.floor((START - phase) / PITCH) - 1; phase + k * PITCH < END + PITCH; k++) {
      const crest = phase + k * PITCH;
      strip(crest - FLANK, MINOR, crest, MAJOR, solid('flankLit'));
      strip(crest + FLAT, MAJOR, crest + FLAT + FLANK, MINOR, solid('flankShade'));
      strip(crest, MAJOR, crest + FLAT, MAJOR, steel);
      trace(edges, helix(crest, MAJOR));
      trace(edges, helix(crest + FLAT, MAJOR));
    }
    line(0.8);
    c.strokeStyle = ink('pale', 0.34);
    c.stroke(edges);
    c.restore();

    // Nut, cut open: only the two section faces are drawn, so the thread stays visible.
    const [left, right] = [middle - HALF_NUT, middle + HALF_NUT];
    for (const side of [-1, 1]) {
      const inner = profile(left, right, side < 0 ? phase : phase + PITCH / 2, 2);
      const face = new Path2D();
      trace(
        face,
        [
          [left, AXIS + side * (MAJOR + 50)],
          [left + 20, AXIS + side * (MAJOR + 50)],
          [left + 20, AXIS + side * (MAJOR + 32)],
          [right, AXIS + side * (MAJOR + 32)],
          ...inner.map(([x, r]): Point => [x, AXIS + side * r]).reverse(),
        ],
        true,
      );
      c.fillStyle = solid('section');
      c.fill(face);
      c.save();
      c.clip(face);
      line(0.8);
      c.strokeStyle = ink('mid', 0.55);
      c.beginPath();
      for (let x = left - 60; x < right + 60; x += 8) {
        c.moveTo(x, AXIS + side * MINOR);
        c.lineTo(x + 80, AXIS + side * (MINOR + 80));
      }
      c.stroke();
      c.restore();
      line(1.2);
      c.strokeStyle = ink('soft', 0.9);
      c.stroke(face);

      // The pulled end's first engaged threads carry the most load.
      const first = side < 0 ? phase : phase + PITCH / 2;
      for (let k = -3; k <= 2; k++) {
        const x = first + k * PITCH + FLAT;
        if (x < left || x + FLANK > right) continue;
        const share = Math.exp(-(right - x) / 95) * load;
        glow(c, x + FLANK / 2, AXIS + side * (MAJOR + MINOR) * 0.5, 26 + 8 * on, 0.75 * share);
        line(3.2);
        c.strokeStyle = ink('heat', clamp(0.25 + share));
        c.beginPath();
        c.moveTo(x, AXIS + side * MAJOR);
        c.lineTo(x + FLANK, AXIS + side * MINOR);
        c.stroke();
      }
    }

    // Tensile load.
    const reach = 26 + 8 * pulse;
    line(2);
    arrow(c, 48, AXIS, 48 - reach, AXIS, ink('heat', 0.6 + 0.4 * pulse), 9);
    arrow(c, WIDTH - 48, AXIS, WIDTH - 48 + reach, AXIS, ink('heat', 0.6 + 0.4 * pulse), 9);
    label('F', 28, AXIS - 17, { tone: 'heat', align: 'center' });
    label('F', WIDTH - 28, AXIS - 17, { tone: 'heat', align: 'center' });

    // Drive torque follows the direction of rotation.
    const spin = Math.sign(speed) || 1;
    const tip = spin > 0 ? 1.15 : -1.15;
    line(1.5);
    c.strokeStyle = ink('pale', 0.75);
    c.beginPath();
    c.ellipse(78, AXIS, 11, 36, 0, -1.15, 1.15);
    c.stroke();
    const [tx, ty] = [78 + 11 * Math.cos(tip), AXIS + 36 * Math.sin(tip)];
    arrow(c, tx + 4, ty - spin * 6, tx - 3, ty + spin * 5, ink('pale', 0.9), 8);

    const bars: [string, number][] = [
      ['F', load],
      ['T', clamp(Math.abs(speed) / 42)],
    ];
    bars.forEach(([name, value], i) => {
      const y = 316 + i * 16;
      label(name, 98, y, { align: 'right' });
      c.fillStyle = ink('dim', 0.6);
      c.fillRect(108, y - 1.5, 120, 3);
      c.fillStyle = ink('heat', 0.9);
      c.fillRect(108, y - 1.5, 120 * value, 3);
    });
  };
}
