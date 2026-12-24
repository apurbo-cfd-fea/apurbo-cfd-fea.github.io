import { smoothstep } from '../useCanvasScene';
import { arrow, clamp, ink, seeded, solid, trace, warmLine, WIDTH, type Point, type Visual } from './kit';

const AXIS = 158;
const [WIDE, NARROW] = [100, 47];
const half = (x: number) => WIDE + (NARROW - WIDE) * smoothstep(215, 405, x);
/** Mean speed relative to the inlet: the round area shrinks with the square of the radius. */
const speedUp = (x: number) => (WIDE / half(x)) ** 2;
const FASTEST = (WIDE / NARROW) ** 2;
/** Turbulent pipe profile, the 1/7 power law, scaled to a mean of 1. */
const profile = (eta: number) => 1.22 * (1 - Math.min(0.999, Math.abs(eta))) ** (1 / 7);

/** Static pressure from Bernoulli plus wall friction, scaled from 1 at the inlet to 0. */
const PRESSURE = (() => {
  const values: number[] = [];
  let friction = 0;
  for (let x = 0; x <= WIDTH; x += 10) {
    friction += 0.012 * speedUp(x) ** 2 * (WIDE / half(x));
    values.push(-(speedUp(x) ** 2) - friction);
  }
  const [top, bottom] = [values[0], values[values.length - 1]];
  return values.map((value) => (value - bottom) / (top - bottom));
})();

/** Gradual contraction: the flow speeds up through the taper while the pressure falls. */
export function createPipeContraction(): Visual {
  const random = seeded(77);
  const tracers = Array.from({ length: 96 }, () => ({ x: 0, eta: random() * 1.9 - 0.95 }));
  // Spread them as a steady flow would: denser where it is slow.
  for (const tracer of tracers) {
    let time = random() * 9;
    while (time > 0) {
      tracer.x += 36 * speedUp(tracer.x) * profile(tracer.eta) * 0.04;
      time -= 0.04;
      if (tracer.x > WIDTH + 20) tracer.x = -10;
    }
  }

  const walls: Point[] = [];
  for (let x = 0; x <= WIDTH; x += 8) walls.push([x, half(x)]);

  return ({ c, dt, on, x: px, y: py, line, label }) => {
    const inlet = 36 * (1 + 1.3 * on);

    /** Lines give way around the pointer, but never through a wall. */
    const bend = (x: number, y: number) => {
      const [dx, dy] = [x - px, y - py];
      const push = on * 20 * Math.exp(-(dx * dx + dy * dy) / 2600) * (dy / (Math.abs(dy) + 9));
      const limit = half(x) - 3;
      return AXIS + clamp(y - AXIS + push, -limit, limit);
    };

    // Pipe walls.
    for (const side of [-1, 1]) {
      c.beginPath();
      trace(c, walls.map(([x, h]): Point => [x, AXIS + side * h]));
      trace(c, []);
      for (let i = walls.length - 1; i >= 0; i--) c.lineTo(walls[i][0], AXIS + side * (walls[i][1] + 11));
      c.closePath();
      c.fillStyle = solid('duct');
      c.fill();
      line(1.4);
      c.strokeStyle = ink('soft', 0.9);
      c.beginPath();
      trace(c, walls.map(([x, h]): Point => [x, AXIS + side * h]));
      c.stroke();
      line(0.8);
      c.strokeStyle = ink('dim', 0.9);
      c.beginPath();
      trace(c, walls.map(([x, h]): Point => [x, AXIS + side * (h + 11)]));
      c.stroke();
    }

    // Streamlines keep their share of the radius.
    const flow = c.createLinearGradient(0, 0, WIDTH, 0);
    flow.addColorStop(0, ink('mid', 0.4));
    flow.addColorStop(0.36, ink('mid', 0.45));
    flow.addColorStop(0.66, ink('heat', 0.6));
    flow.addColorStop(1, ink('heat', 0.65));
    line(0.9);
    c.strokeStyle = flow;
    c.beginPath();
    for (let i = -5; i <= 5; i++) {
      const eta = i / 5.8;
      for (let x = 0; x <= WIDTH; x += 8) {
        const y = bend(x, AXIS + eta * half(x));
        if (x) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
    }
    c.stroke();

    // Tracer streaks are as long as the flow is fast.
    const bins = Array.from({ length: 6 }, () => new Path2D());
    for (const tracer of tracers) {
      const rate = speedUp(tracer.x) * profile(tracer.eta);
      tracer.x += inlet * rate * dt;
      if (tracer.x > WIDTH + 30) {
        tracer.x = -10;
        tracer.eta = random() * 1.9 - 0.95;
      }
      const tail = tracer.x - 3 - rate * (4 + 3 * on);
      const bin = bins[Math.min(5, Math.floor((rate / FASTEST / 1.15) * 6))];
      bin.moveTo(tail, bend(tail, AXIS + tracer.eta * half(tail)));
      bin.lineTo(tracer.x, bend(tracer.x, AXIS + tracer.eta * half(tracer.x)));
    }
    line(2);
    bins.forEach((bin, i) => {
      c.strokeStyle = warmLine(0.35 + (0.65 * i) / 4.5);
      c.stroke(bin);
    });

    // Velocity profiles upstream and downstream.
    for (const [x0, bright] of [
      [92, false],
      [500, true],
    ] as const) {
      const h = half(x0);
      const reach = 13 * speedUp(x0) + 8;
      const curve: Point[] = [];
      for (let i = -20; i <= 20; i++) {
        const eta = Math.sin((i / 20) * (Math.PI / 2));
        curve.push([x0 + reach * profile(eta) * (Math.abs(i) === 20 ? 0 : 1), AXIS + eta * h]);
      }
      c.fillStyle = bright ? ink('glow', 0.13) : ink('soft', 0.1);
      c.beginPath();
      trace(c, [[x0, AXIS - h], ...curve, [x0, AXIS + h]], true);
      c.fill();
      line(1.5);
      const colour = bright ? ink('core', 0.95) : ink('pale', 0.8);
      c.strokeStyle = colour;
      c.stroke();
      line(1);
      for (const eta of [-0.66, -0.33, 0, 0.33, 0.66])
        arrow(c, x0, AXIS + eta * h, x0 + reach * profile(eta), AXIS + eta * h, colour, 5);
    }

    // Pressure falls as the centreline speed climbs.
    const base = 330;
    const tall = 46;
    line(1);
    for (let i = 6; i < PRESSURE.length - 5; i += 2) {
      c.strokeStyle = ink('soft', 0.1 + 0.4 * PRESSURE[i]);
      c.beginPath();
      c.moveTo(i * 10, base);
      c.lineTo(i * 10, base - tall * PRESSURE[i]);
      c.stroke();
    }
    line(1.4);
    c.strokeStyle = ink('soft', 0.9);
    c.beginPath();
    for (let i = 6; i < PRESSURE.length - 5; i++) c.lineTo(i * 10, base - tall * PRESSURE[i]);
    c.stroke();
    c.strokeStyle = ink('heat', 0.95);
    c.beginPath();
    for (let x = 60; x <= 590; x += 10) c.lineTo(x, base - (tall * (speedUp(x) - 1)) / (FASTEST - 1));
    c.stroke();
    label('p', 46, base - tall, { align: 'center' });
    label('u', 604, base - tall, { tone: 'heat', align: 'center' });
  };
}
