import { canvasTheme } from '../canvasTheme';
import { smoothstep } from '../useCanvasScene';
import { arrow, clamp, glow, ink, mesh, seeded, trace, warm, WIDTH, type Point, type Visual } from './kit';

const AXIS = 182;
const BODY = { x: 142, r: 25 };
const FLAP = 176;
const TIP = BODY.x + BODY.r + FLAP;
const HALF = 5;
const VORTICES = 9;

/** Flexible flap behind a bluff body: its flutter and the vortices it sheds share one beat. */
export function createFutureFsi(): Visual {
  let beat = 3.35;
  const random = seeded(12);
  const dust = Array.from({ length: 90 }, () => ({ x: random() * WIDTH, y: 24 + random() * 312 }));

  return ({ c, dt, on, x: px, y: py, line }) => {
    // One beat is a full flutter cycle: two vortices, one from each side.
    beat += dt * (0.52 + 0.4 * on);
    const swing = 30 + 15 * on;
    const flapY = (s: number) =>
      AXIS + swing * s * s * (1.35 - 0.35 * s) * Math.sin((beat - 0.42 * s) * Math.PI * 2);

    const half = Math.floor(beat * 2 - 0.35);
    const vortices = Array.from({ length: VORTICES }, (_, i) => {
      const age = beat - (half - i + 0.35) / 2;
      const side = (half - i) % 2 ? 1 : -1;
      return {
        x: TIP + 4 + 104 * age,
        y: AXIS + side * (17 + 5 * Math.min(1, age)),
        side,
        age,
        core: 13 + 5 * age,
        power: smoothstep(0, 0.35, age) * Math.exp(-age * 0.24),
      };
    });

    /** Uniform stream, the body's displacement, and the shed vortices. */
    const flow = (x: number, y: number): Point => {
      let [u, v] = [1, 0];
      const [bx, by] = [x - BODY.x, y - AXIS];
      const r2 = Math.max(BODY.r ** 2, bx * bx + by * by);
      const k = BODY.r ** 2 / (r2 * r2);
      u -= k * (bx * bx - by * by);
      v -= 2 * k * bx * by;
      for (const vortex of vortices) {
        const [dx, dy] = [x - vortex.x, y - vortex.y];
        const d2 = dx * dx + dy * dy + 1;
        if (d2 > 12000) continue;
        const spin = (vortex.side * 24 * vortex.power * (1 - Math.exp(-d2 / vortex.core ** 2))) / d2;
        u += spin * dy;
        v -= spin * dx;
      }
      const [dx, dy] = [x - px, y - py];
      v += on * 0.55 * Math.exp(-(dx * dx + dy * dy) / 1500) * Math.sign(dy);
      return [Math.max(0.15, u), v];
    };
    /** Keeps a line on its own side of the solid parts. */
    const outside = (x: number, y: number, side: number) => {
      if (x > BODY.x - BODY.r && x < BODY.x + BODY.r) {
        const rim = Math.sqrt(BODY.r ** 2 - (x - BODY.x) ** 2) + 3;
        if (side * (y - AXIS) < rim) return AXIS + side * rim;
      } else if (x >= BODY.x + BODY.r && x < TIP) {
        const skin = flapY((x - BODY.x - BODY.r) / FLAP) + side * (HALF + 4);
        if (side * (y - skin) < 0) return skin;
      }
      return y;
    };

    line(1);
    for (let i = 0; i < 14; i++) {
      const start = 28 + i * 23.4;
      const side = start < AXIS ? -1 : 1;
      const close = Math.exp(-(((start - AXIS) / 62) ** 2));
      c.strokeStyle = ink('soft', 0.26 + 0.3 * close);
      c.beginPath();
      let [x, y] = [-6, start];
      c.moveTo(x, y);
      while (x < WIDTH + 6) {
        const [u, v] = flow(x, y);
        x += 7;
        y = outside(x, y + clamp(v / u, -1.6, 1.6) * 7, side);
        c.lineTo(x, y);
      }
      c.stroke();
    }

    // Tracers drift with the same field.
    line(2);
    c.strokeStyle = ink('pale', 0.55);
    c.beginPath();
    for (const speck of dust) {
      const [u, v] = flow(speck.x, speck.y);
      const pace = 78 * (1 + 0.6 * on);
      speck.x += u * pace * dt;
      speck.y = outside(speck.x, speck.y + v * pace * dt, speck.y < AXIS ? -1 : 1);
      if (speck.x > WIDTH + 8 || speck.y < 6 || speck.y > 354) {
        speck.x = -8;
        speck.y = 24 + random() * 312;
      }
      trace(c, [[speck.x - u * 5, speck.y - v * 5], [speck.x, speck.y]]);
    }
    c.stroke();

    // Vortex cores: spirals that turn with their circulation.
    for (const vortex of vortices) {
      const strength = vortex.power * clamp((WIDTH + 20 - vortex.x) / 90);
      if (strength < 0.03 || vortex.age < 0) continue;
      const bright = vortex.side > 0;
      const size = 12 + 13 * smoothstep(0, 0.8, vortex.age) + 3 * vortex.age;
      glow(c, vortex.x, vortex.y, size * 1.9, (bright ? 0.5 : 0.3) * strength);
      c.strokeStyle = bright ? ink('heat', 0.95 * strength) : ink('core', 0.6 * strength);
      line(1.8);
      for (const arm of [0, Math.PI]) {
        c.beginPath();
        for (let i = 0; i <= 26; i++) {
          const share = i / 26;
          const angle = arm - vortex.side * (share * 4.4 - vortex.age * 7);
          const radius = size * share;
          c.lineTo(vortex.x + Math.cos(angle) * radius, vortex.y + Math.sin(angle) * radius);
        }
        c.stroke();
      }
    }

    // Flap: beam elements coloured by bending strain.
    const parts = 24;
    const spine = Array.from({ length: parts + 1 }, (_, i): Point => [
      BODY.x + BODY.r - 2 + (i / parts) * (FLAP + 2),
      flapY(i / parts),
    ]);
    const bent = (i: number) => {
      const k = clamp(i, 1, parts - 1);
      return Math.abs(spine[k - 1][1] - 2 * spine[k][1] + spine[k + 1][1]);
    };
    const skin = (i: number, side: number): Point => {
      const [p, q] = [spine[Math.max(0, i - 1)], spine[Math.min(parts, i + 1)]];
      const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [spine[i][0] - ((q[1] - p[1]) / length) * HALF * side, spine[i][1] + ((q[0] - p[0]) / length) * HALF * side];
    };
    for (let i = 0; i < parts; i++) {
      c.fillStyle = warm(0.2 + (bent(i) + bent(i + 1)) * 0.62);
      c.beginPath();
      trace(c, [skin(i, -1), skin(i + 1, -1), skin(i + 1, 1), skin(i, 1)], true);
      c.fill();
    }
    line(0.7);
    c.strokeStyle = mesh(0.7);
    c.beginPath();
    for (let i = 1; i < parts; i++) trace(c, [skin(i, -1), skin(i, 1)]);
    c.stroke();
    line(1.3);
    c.strokeStyle = ink('pale', 0.9);
    c.beginPath();
    trace(
      c,
      [...spine.map((_, i) => skin(i, -1)), ...spine.map((_, i) => skin(parts - i, 1))],
      true,
    );
    c.stroke();

    // Fluid load on the flap, against its motion.
    line(1.3);
    for (const s of [0.45, 0.65, 0.85]) {
      const lift = -Math.cos((beat - 0.42 * s) * Math.PI * 2);
      if (Math.abs(lift) < 0.2) continue;
      const [ax, ay] = [BODY.x + BODY.r + s * FLAP, flapY(s)];
      const side = lift > 0 ? -1 : 1;
      const from = ay + side * (HALF + 8 + 20 * Math.abs(lift));
      arrow(c, ax, from, ax, ay + side * (HALF + 3), ink('heat', 0.35 + 0.55 * Math.abs(lift)), 6);
    }

    // Bluff body.
    const metal = c.createRadialGradient(BODY.x - 8, AXIS - 9, 2, BODY.x, AXIS, BODY.r);
    metal.addColorStop(0, canvasTheme.current.ball[0]);
    metal.addColorStop(1, canvasTheme.current.ball[1]);
    c.fillStyle = metal;
    c.beginPath();
    c.arc(BODY.x, AXIS, BODY.r, 0, 7);
    c.fill();
    line(1.4);
    c.strokeStyle = ink('pale', 0.85);
    c.stroke();
  };
}
