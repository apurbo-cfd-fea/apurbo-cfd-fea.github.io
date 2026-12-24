import { arrow, clamp, glow, ink, seeded, solid, trace, WIDTH, type Point, type Visual } from './kit';

const WALL = 292;
const LEADING = 58;
const PLUMES = 6;

/** Cross-flow over a heated plate: a growing thermal boundary layer that sheds warm plumes. */
export function createFutureThermoFluids(): Visual {
  const random = seeded(31);
  const spread = Array.from({ length: PLUMES }, () => random());
  const drops = Array.from({ length: 34 }, () => ({ x: random() * WIDTH, lane: Math.floor(random() * 6) }));

  return ({ c, t, dt, on, x: px, line, label }) => {
    /** Extra heat near the pointer. */
    const boost = (x: number) => on * Math.exp(-(((x - px) / 90) ** 2));
    /** Grows with the square root of distance, as a laminar boundary layer does. */
    const thickness = (x: number) =>
      x <= LEADING
        ? 0
        : 3.5 *
          Math.sqrt(x - LEADING) *
          (1 + 0.13 * Math.sin(x / 34 - t * 2.1) * clamp((x - LEADING) / 160) + 0.75 * boost(x));

    // Warm layer, built from isotherms: hottest at the wall.
    const levels = [1.45, 1.15, 0.9, 0.66, 0.44, 0.24];
    levels.forEach((level, i) => {
      const edge: Point[] = [];
      for (let x = LEADING; x <= WIDTH; x += 8) edge.push([x, WALL - thickness(x) * level]);
      c.beginPath();
      trace(c, [...edge, [WIDTH, WALL], [LEADING, WALL]], true);
      c.fillStyle = ink('glow', 0.05 + i * 0.026);
      c.fill();
      line(i ? 0.9 : 1.3);
      c.strokeStyle = ink('heat', i ? 0.16 + i * 0.05 : 0.5);
      c.beginPath();
      trace(c, edge);
      c.stroke();
    });

    // Cross-flow, lifted by the layer below and by each plume.
    const plumes = spread.map((offset, i) => {
      const age = (((t * 0.17 + i / PLUMES) % 1) + 1) % 1;
      const start = 120 + offset * 60 + ((i * 2.3) % PLUMES) * 72;
      const strong = 1 + 0.7 * boost(start + 40);
      const rise = 168 * strong * (1 - Math.exp(-age * 1.9));
      return {
        age,
        root: start + age * 118,
        head: start + age * 118 + 70 * age * age + 12,
        y: WALL - thickness(start) * 0.8 - rise,
        size: (7 + 30 * age ** 0.7) * Math.sqrt(strong),
        alpha: clamp(age * 7) * (1 - age) ** 0.75,
      };
    });
    const lane = (i: number, x: number) => {
      const y = 44 + i * 27;
      let lift = thickness(x) * 0.2 * (i / 5);
      for (const plume of plumes)
        lift += 16 * plume.alpha * Math.exp(-(((x - plume.head) / 62) ** 2)) * Math.exp(-(((y - plume.y) / 64) ** 2));
      return y - lift;
    };
    line(1);
    c.strokeStyle = ink('mid', 0.5);
    c.beginPath();
    for (let i = 0; i < 6; i++) for (let x = 0; x <= WIDTH; x += 10) c[x ? 'lineTo' : 'moveTo'](x, lane(i, x));
    c.stroke();
    line(1.9);
    c.strokeStyle = ink('soft', 0.8);
    c.beginPath();
    for (const drop of drops) {
      drop.x += (92 - drop.lane * 6) * dt;
      if (drop.x > WIDTH + 20) drop.x = -20;
      trace(c, [[drop.x - 15, lane(drop.lane, drop.x - 15)], [drop.x, lane(drop.lane, drop.x)]]);
    }
    c.stroke();

    // Plumes: a leaning stem under a cap that rolls up on both sides.
    for (const { age, root, head, y, size, alpha } of plumes) {
      if (alpha < 0.02) continue;
      const colour = ink('heat', 0.9 * alpha);
      glow(c, head, y + size * 0.3, size * 2, 0.34 * alpha);
      const stem = c.createLinearGradient(0, WALL, 0, y);
      stem.addColorStop(0, ink('heat', 0));
      stem.addColorStop(0.35, ink('heat', 0.35 * alpha));
      stem.addColorStop(1, colour);
      c.strokeStyle = stem;
      line(1.3);
      c.beginPath();
      for (const side of [-1, 1]) {
        c.moveTo(root + side * 11, WALL - 6);
        c.bezierCurveTo(root + side * 5, WALL - 40, head - 26 + side * 4, y + size * 1.9, head + side * size * 0.16, y + size * 0.45);
      }
      c.stroke();
      c.strokeStyle = colour;
      line(1.6);
      for (const side of [-1, 1]) {
        c.beginPath();
        const turns = 1.15 + 0.7 * age;
        for (let i = 0; i <= 36; i++) {
          const share = i / 36;
          const radius = size * 0.56 * (1 - 0.86 * share);
          const angle = -Math.PI / 2 - side * 0.35 + side * share * turns * Math.PI * 2;
          c.lineTo(head + side * size * 0.52 + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
        }
        c.stroke();
      }
      c.beginPath();
      c.ellipse(head, y - size * 0.18, size * 0.78, size * 0.5, 0, Math.PI * 1.08, Math.PI * 1.92);
      c.stroke();
    }

    // Heated plate with its heat flux.
    const plate = c.createLinearGradient(LEADING, 0, WIDTH, 0);
    plate.addColorStop(0, ink('heat', 0.95));
    plate.addColorStop(1, ink('heat', 0.7));
    c.fillStyle = solid('duct');
    c.fillRect(LEADING, WALL, WIDTH - LEADING, 18);
    c.fillStyle = plate;
    c.fillRect(LEADING, WALL, WIDTH - LEADING, 3);
    line(1.4);
    for (let x = LEADING + 22; x < WIDTH - 10; x += 38) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3 - x / 60);
      const reach = 12 + 6 * pulse + 9 * boost(x);
      arrow(c, x, 340, x, 340 - reach, ink('heat', clamp(0.35 + 0.35 * pulse + 0.4 * boost(x))), 6);
    }
    label('q″', LEADING - 16, 330, { tone: 'heat', align: 'center', size: 12 });
    label('δ', 604, WALL - thickness(604) * 1.45 - 12, { tone: 'heat', align: 'center', size: 12 });
    label('T', 604 + 9, WALL - thickness(604) * 1.45 - 8, { tone: 'heat', align: 'center', size: 9 });
  };
}
