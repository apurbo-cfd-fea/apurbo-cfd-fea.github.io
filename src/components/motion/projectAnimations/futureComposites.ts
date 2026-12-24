import { ease } from '../useCanvasScene';
import { clamp, ink, solid, trace, view, WIDTH, type Point, type Visual } from './kit';

const PLIES = [
  { angle: 90, name: '90°' },
  { angle: -45, name: '-45°' },
  { angle: 45, name: '+45°' },
  { angle: 0, name: '0°' },
];
const [A, B] = [138, 96];
const SPACING = 11;
const THICK = 5;

/** Fibres of one ply, clipped to the rectangle. */
const FIBRES = PLIES.map(({ angle }) => {
  const [ux, uy] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  const lines: [Point, Point][] = [];
  for (let d = -240; d <= 240; d += SPACING) {
    const [ox, oy] = [-uy * d, ux * d];
    let [from, to] = [-1e3, 1e3];
    for (const [o, u, half] of [
      [ox, ux, A],
      [oy, uy, B],
    ]) {
      if (Math.abs(u) < 1e-6) {
        if (Math.abs(o) > half - 2) to = -1e4;
        continue;
      }
      const [p, q] = [(-half - o) / u, (half - o) / u];
      from = Math.max(from, Math.min(p, q));
      to = Math.min(to, Math.max(p, q));
    }
    if (to - from > 6) lines.push([[ox + ux * from, oy + uy * from], [ox + ux * to, oy + uy * to]]);
  }
  return lines;
});

/** Four-ply layup breathing apart. Light runs along the fibres of the ply under the pointer. */
export function createFutureComposites(): Visual {
  const lit = [0.25, 0.25, 0.25, 0.25];

  return ({ c, t, dt, on, x, y, still, line, label }) => {
    const breath = still ? 1 : 0.5 - 0.5 * Math.cos(t * 0.75 + 1.4);
    const gap = 13 + 45 * breath;
    const yaw = 0.62 + 0.09 * Math.sin(t * 0.4) + on * (x / WIDTH - 0.5) * 0.35;
    const camera = view(yaw, 0.52, WIDTH / 2 - 20, 186);
    const heightOf = (i: number) => (i - 1.5) * gap;

    // The nearest ply to the pointer lights up.
    let nearest = 0;
    let best = Infinity;
    PLIES.forEach((_, i) => {
      const distance = Math.abs(camera.at(0, 0, heightOf(i))[1] - y);
      if (distance < best) [best, nearest] = [distance, i];
    });
    const turn = Math.floor(t / 1.6) % 4;

    // Guides show how the corners line up.
    c.setLineDash([3, 5]);
    line(0.9);
    c.strokeStyle = ink('mid', 0.55);
    c.beginPath();
    for (const [gx, gy] of [
      [A, -B],
      [A, B],
      [-A, B],
    ])
      trace(c, [camera.at(gx, gy, heightOf(0)), camera.at(gx, gy, heightOf(3))]);
    c.stroke();
    c.setLineDash([]);

    PLIES.forEach(({ name }, i) => {
      const z = heightOf(i);
      const goal = on > 0.15 ? (i === nearest ? 1 : 0.05) : i === turn || still ? 0.62 : 0.2;
      lit[i] = ease(lit[i], goal, dt, 5);
      const heat = lit[i];
      const at = (px: number, py: number, lift = 0) => camera.at(px, py, z + lift);

      // Edges facing the viewer, then the face.
      c.fillStyle = solid('ply');
      line(1);
      c.strokeStyle = ink('mid', 0.9);
      for (const [p, q] of [
        [[A, -B], [A, B]],
        [[-A, B], [A, B]],
      ]) {
        c.beginPath();
        trace(c, [at(p[0], p[1]), at(q[0], q[1]), at(q[0], q[1], -THICK), at(p[0], p[1], -THICK)], true);
        c.fill();
        c.stroke();
      }
      const face = [at(-A, -B), at(A, -B), at(A, B), at(-A, B)];
      c.beginPath();
      trace(c, face, true);
      c.fillStyle = solid('plyFace');
      c.fill();
      if (heat > 0.02) {
        c.fillStyle = ink('glow', 0.13 * heat);
        c.fill();
      }

      line(2.6);
      c.strokeStyle = ink('dim', 0.95);
      c.beginPath();
      for (const [p, q] of FIBRES[i]) trace(c, [at(...p), at(...q)]);
      c.stroke();
      line(1.3);
      c.strokeStyle = ink('soft', 0.38);
      c.stroke();
      c.strokeStyle = ink('heat', 0.85 * heat);
      c.stroke();

      // Glints run along each fibre, slightly out of step.
      line(2.6);
      c.strokeStyle = ink('spark', clamp(0.25 + heat));
      c.beginPath();
      FIBRES[i].forEach(([p, q], k) => {
        const share = (((t * 0.42 + k * 0.137) % 1.5) + 1.5) % 1.5;
        if (share > 1) return;
        const [from, to] = [clamp(share - 0.09), clamp(share + 0.02)];
        trace(c, [
          at(p[0] + (q[0] - p[0]) * from, p[1] + (q[1] - p[1]) * from),
          at(p[0] + (q[0] - p[0]) * to, p[1] + (q[1] - p[1]) * to),
        ]);
      });
      c.stroke();

      line(1.3);
      c.strokeStyle = heat > 0.4 ? ink('heat', 0.9) : ink('soft', 0.8);
      c.beginPath();
      trace(c, face, true);
      c.stroke();

      const [ex, ey] = at(A, -B);
      line(1);
      c.strokeStyle = heat > 0.4 ? ink('heat', 0.8) : ink('mid', 0.8);
      c.beginPath();
      trace(c, [[ex + 6, ey], [ex + 28, ey]]);
      c.stroke();
      label(name, ex + 35, ey, { tone: heat > 0.4 ? 'heat' : 'soft', size: 12 });
    });
  };
}
