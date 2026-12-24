import { arrow, clamp, ink, mesh, trace, view, warm, WIDTH, type Point, type Visual } from './kit';

/** Half sides of the plate and the mesh. */
const [A, B] = [196, 122];
const [NX, NY] = [20, 13];
const NU = 0.3;
const camera = view(0.6, 0.66, WIDTH / 2, 214);

/** Deflected shape of a plate with all edges clamped: zero height and zero slope at the rim. */
const shape = (u: number, v: number) => (1 - u * u) ** 2 * (1 - v * v) ** 2;

/** Moves the peak to `peak` while -1 and 1 stay where they are. */
const shifted = (u: number, peak: number) => (u - peak) / (1 - peak * u);

/** Uniform pressure on a fully clamped plate: bending peaks at the centre and the clamped edges. */
export function createClampedPlate(): Visual {
  return ({ c, t, on, x, y, still, line, label }) => {
    const load = still ? 1 : mixCycle(t);
    const [gx, gy] = camera.ground(x, y);
    const px = clamp(gx / A, -0.62, 0.62) * on;
    const py = clamp(gy / B, -0.62, 0.62) * on;
    const sag = 58 * load;
    const w = (u: number, v: number) => shape(shifted(u, px), shifted(v, py));

    // Clamped rim.
    line(1);
    c.strokeStyle = ink('mid', 0.85);
    c.beginPath();
    const rim = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number) => {
      const count = Math.round(Math.hypot(x1 - x0, y1 - y0) / 13);
      for (let i = 0; i <= count; i++) {
        const [ex, ey] = [x0 + ((x1 - x0) * i) / count, y0 + ((y1 - y0) * i) / count];
        const [ux, uy] = [((x1 - x0) / count) * 0.7, ((y1 - y0) / count) * 0.7];
        trace(c, [camera.at(ex, ey, 0), camera.at(ex + nx * 14 - ux, ey + ny * 14 - uy, 0)]);
      }
    };
    rim(-A, -B, A, -B, 0, -1);
    rim(-A, B, A, B, 0, 1);
    rim(-A, -B, -A, B, -1, 0);
    rim(A, -B, A, B, 1, 0);
    c.stroke();

    const nodes: Point[] = [];
    const stress: number[] = [];
    const e = 0.05;
    for (let j = 0; j <= NY; j++) {
      for (let i = 0; i <= NX; i++) {
        const [u, v] = [(i / NX) * 2 - 1, (j / NY) * 2 - 1];
        nodes.push(camera.at(u * A, v * B, -sag * w(u, v)));
        // Surface bending stress from the curvature, combined as von Mises.
        const [iu, iv] = [clamp(u, -1 + e, 1 - e), clamp(v, -1 + e, 1 - e)];
        const here = 2 * w(iu, iv);
        const kx = (w(iu + e, iv) + w(iu - e, iv) - here) / (e * e) / (A * A);
        const ky = (w(iu, iv + e) + w(iu, iv - e) - here) / (e * e) / (B * B);
        const [sx, sy] = [kx + NU * ky, ky + NU * kx];
        stress.push((Math.sqrt(sx * sx - sx * sy + sy * sy) * B * B) / 5.6);
      }
    }
    const stride = NX + 1;
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        const n = j * stride + i;
        c.fillStyle = warm(((stress[n] + stress[n + 1] + stress[n + stride] + stress[n + stride + 1]) / 4) * load);
        c.beginPath();
        trace(c, [nodes[n], nodes[n + 1], nodes[n + stride + 1], nodes[n + stride]], true);
        c.fill();
      }
    }
    line(0.75);
    c.strokeStyle = mesh(0.62);
    c.beginPath();
    for (let j = 0; j <= NY; j++) trace(c, nodes.slice(j * stride, (j + 1) * stride));
    for (let i = 0; i <= NX; i++) trace(c, Array.from({ length: NY + 1 }, (_, j) => nodes[j * stride + i]));
    c.stroke();
    line(1.6);
    c.strokeStyle = ink('pale', 0.85);
    c.beginPath();
    trace(c, [camera.at(-A, -B, 0), camera.at(A, -B, 0), camera.at(A, B, 0), camera.at(-A, B, 0)], true);
    c.stroke();

    // Uniform pressure: every arrow is the same length.
    const length = 16 + 24 * load;
    line(1.1);
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 6; i++) {
        const [u, v] = [((i + 0.5) / 6) * 2 - 1, ((j + 0.5) / 4) * 2 - 1];
        const [ax, ay] = camera.at(u * A, v * B, 5 - sag * w(u, v));
        arrow(c, ax, ay - length, ax, ay, ink('pale', 0.3 + 0.5 * load), 6);
        if (j === 0 && i === 2) label('p', ax, ay - length - 12, { tone: 'pale', align: 'center', size: 13 });
      }
    }
  };
}

const mixCycle = (t: number) => 0.56 - 0.44 * Math.cos(t * 1.25 + 0.6);
