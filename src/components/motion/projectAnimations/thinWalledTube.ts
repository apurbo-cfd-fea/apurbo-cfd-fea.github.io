import { arrow, clamp, ink, mesh, mix, solid as part, trace, view, warm, WIDTH, type Point, type Visual } from './kit';

const LENGTH = 200;
/** Mid-surface radius, and half the wall drawn on the solid side. */
const RADIUS = 66;
const WALL = 6;
const [ALONG, AROUND] = [24, 28];
const camera = view(0.44, 0.4, WIDTH / 2 - 14, 186);
const TURN = Math.PI * 2;

/**
 * One tube, two models: a single shell surface on the left, layered solid bricks on the
 * right. Pull and twist act together, so the bands follow the principal stress direction.
 */
export function createThinWalledTube(): Visual {
  return ({ c, t, on, x: pointer, line, label }) => {
    const reach = (pointer / WIDTH - 0.5) * 2;
    const twist = mix(Math.sin(t * 0.95 + 0.9), clamp(reach * 1.25, -1, 1), clamp(on));
    const pull = mix(0.62 + 0.3 * Math.sin(t * 0.7), 0.25 + 0.75 * Math.abs(reach), clamp(on));

    const stretch = 1 + 0.07 * pull;
    const at = (x: number, angle: number, radius: number): Point =>
      camera.at(
        -LENGTH + (x + LENGTH) * stretch,
        radius * Math.cos(angle),
        radius * Math.sin(angle),
      );
    /** Material lines turn with the twist, which grows from the fixed end. */
    const turned = (x: number, angle: number) => angle + (0.75 * twist * (x + LENGTH)) / (2 * LENGTH);

    // Fixed end.
    const plate = 98;
    const corner = (y: number, z: number) => camera.at(-LENGTH, y, z);
    c.beginPath();
    trace(c, [corner(-plate, -plate), corner(plate, -plate), corner(plate, plate), corner(-plate, plate)], true);
    c.fillStyle = part('plate');
    c.fill();
    line(1.1);
    c.strokeStyle = ink('mid', 0.9);
    c.stroke();
    c.save();
    c.clip();
    c.beginPath();
    for (let i = -14; i < 15; i++) trace(c, [corner(i * 14 - plate, -plate), corner(i * 14 + plate, plate)]);
    line(0.7);
    c.strokeStyle = ink('dim', 0.8);
    c.stroke();
    c.restore();

    // Von Mises level, and helical bands along the principal direction.
    const [sigma, tau] = [pull * 0.75, twist * 0.62];
    const level = Math.sqrt(sigma * sigma + 3 * tau * tau) / 1.3;
    const slope = Math.tan(0.5 * Math.atan2(2 * tau, Math.max(0.05, sigma)));
    const band = (x: number, angle: number) =>
      (0.5 + 0.5 * Math.cos(2 * (angle - (slope * x) / RADIUS) - t * 1.6)) ** 2;

    const [, ty, tz] = camera.toward;
    const shell = new Path2D();
    const solid = new Path2D();
    for (let i = 0; i < ALONG; i++) {
      const x0 = -LENGTH + (i / ALONG) * 2 * LENGTH;
      const x1 = x0 + (2 * LENGTH) / ALONG;
      const isSolid = i >= ALONG / 2;
      const radius = isSolid ? RADIUS + WALL : RADIUS;
      for (let j = 0; j < AROUND; j++) {
        const a0 = (j / AROUND) * TURN;
        const a1 = ((j + 1) / AROUND) * TURN;
        const middle = turned((x0 + x1) / 2, (a0 + a1) / 2);
        const facing = Math.cos(middle) * ty + Math.sin(middle) * tz;
        if (facing < -0.12) continue;
        const quad = [
          at(x0, turned(x0, a0), radius),
          at(x1, turned(x1, a0), radius),
          at(x1, turned(x1, a1), radius),
          at(x0, turned(x0, a1), radius),
        ];
        c.fillStyle = warm(level * (0.3 + 0.8 * band((x0 + x1) / 2, middle)) * (0.62 + 0.38 * facing));
        c.beginPath();
        trace(c, quad, true);
        c.fill();
        if (facing < 0) continue;
        trace(isSolid ? solid : shell, quad, true);
        // Bricks: every second row is offset by half an element.
        if (isSolid && j % 2) {
          const half = (x0 + x1) / 2;
          trace(solid, [at(half, turned(half, a0), radius), at(half, turned(half, a1), radius)]);
        }
      }
    }
    line(0.7);
    c.strokeStyle = mesh(0.6);
    c.stroke(shell);
    line(0.85);
    c.strokeStyle = mesh(0.85);
    c.stroke(solid);

    // Open end: two layers of bricks through the wall.
    const ring = (radius: number) =>
      Array.from({ length: 49 }, (_, i) => at(LENGTH, (i / 48) * TURN, radius));
    c.beginPath();
    trace(c, ring(RADIUS + WALL), true);
    trace(c, ring(RADIUS - WALL), true);
    c.fillStyle = warm(level * 0.62);
    c.fill('evenodd');
    c.beginPath();
    trace(c, ring(RADIUS - WALL), true);
    c.fillStyle = part('bore');
    c.fill();
    line(1);
    c.strokeStyle = ink('pale', 0.75);
    c.beginPath();
    trace(c, ring(RADIUS + WALL), true);
    trace(c, ring(RADIUS - WALL), true);
    c.stroke();
    line(0.7);
    c.strokeStyle = mesh(0.9);
    c.beginPath();
    trace(c, ring(RADIUS), true);
    for (let j = 0; j < AROUND; j++) {
      const angle = turned(LENGTH, (j / AROUND) * TURN);
      trace(c, [at(LENGTH, angle, RADIUS - WALL), at(LENGTH, angle, RADIUS + WALL)]);
    }
    c.stroke();

    // Seam between the two models.
    const facingAngle = Math.atan2(tz, ty);
    c.setLineDash([5, 4]);
    line(1.8);
    c.strokeStyle = ink('pale');
    c.beginPath();
    trace(
      c,
      Array.from({ length: 25 }, (_, i) => at(0, facingAngle + (i / 24 - 0.5) * Math.PI, RADIUS + WALL + 1)),
    );
    c.stroke();
    c.setLineDash([]);
    const [sx, sy] = at(-LENGTH / 2, facingAngle + Math.PI / 2, RADIUS);
    label('SHELL', sx - 4, sy - 16, { align: 'center', tone: 'pale' });
    const [bx, by] = at(LENGTH / 2, facingAngle + Math.PI / 2, RADIUS + WALL);
    label('3D SOLID', bx + 14, by - 16, { align: 'center', tone: 'pale' });

    // Axial pull and twisting moment on the free end.
    const [ax, ay] = camera.at(LENGTH * (1 + 0.14 * pull) + 6, 0, 0);
    const [ex, ey] = camera.at(LENGTH * (1 + 0.14 * pull) + 34 + 44 * pull, 0, 0);
    line(2.2);
    arrow(c, ax, ay, ex, ey, ink('heat'), 10);
    label('F', ex + 9, ey + 8, { tone: 'heat', size: 12 });

    const way = twist < 0 ? -1 : 1;
    const size = Math.abs(twist);
    const startAngle = facingAngle - way * (0.4 + 1.5 * size);
    const arc = Array.from({ length: 21 }, (_, i) =>
      camera.at(
        LENGTH + 64,
        40 * Math.cos(startAngle + way * (0.8 + 3 * size) * (i / 20)),
        40 * Math.sin(startAngle + way * (0.8 + 3 * size) * (i / 20)),
      ),
    );
    line(2);
    c.strokeStyle = ink('heat', 0.35 + 0.65 * size);
    c.beginPath();
    trace(c, arc.slice(0, 20));
    c.stroke();
    arrow(c, ...arc[17], ...arc[20], ink('heat', 0.35 + 0.65 * size), 10);
    label('T', arc[0][0] + 10, arc[0][1] + way * 8, { tone: 'heat', size: 12 });
  };
}
