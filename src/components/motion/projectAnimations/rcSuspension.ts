import { canvasTheme } from '../canvasTheme';
import { ease } from '../useCanvasScene';
import { clamp, glow, ink, mix, solid, trace, WIDTH, type Point, type Visual } from './kit';

const WHEEL = 58;
const HUB_X = 236;
const ARM = 172;
const ROAD = 314;
/** Resting height of the chassis above the hub. */
const RIDE = 118;

const bump = (s: number) =>
  Math.max(0, Math.sin(s / 46)) ** 3 + 0.5 * Math.max(0, Math.sin(s / 28 + 1.4)) ** 3;

/**
 * Quarter-car model: the wheel follows the road, the chassis is a mass on the spring and
 * damper. The arm and strut are then drawn from the real pivot positions.
 */
export function createRcSuspension(): Visual {
  let travelled = 128;
  let rough = 26;
  let body = ROAD - WHEEL - RIDE - 11;
  let bodySpeed = 0;
  let lastHub = body + RIDE;
  let flash = 0.35;
  let rest = 0;
  const history: [number, number][] = [];

  return ({ c, dt, on, line, label }) => {
    const speed = 138 * (1 + 0.95 * on);
    rough = ease(rough, mix(26, 40, clamp(on)), dt, 3);
    const road = (x: number, along: number) => ROAD - rough * bump(x - HUB_X + along);

    /** Highest hub position the tyre allows: it touches wherever the road reaches it first. */
    const hubAt = (along: number) => {
      let y = Infinity;
      for (let dx = -WHEEL + 4; dx < WHEEL; dx += 6)
        y = Math.min(y, road(HUB_X + dx, along) - Math.sqrt(WHEEL * WHEEL - dx * dx));
      return y;
    };

    const steps = 4;
    for (let i = 0; i < steps && dt; i++) {
      const h = dt / steps;
      travelled += speed * h;
      const hub = hubAt(travelled);
      const hubSpeed = clamp((hub - lastHub) / h, -900, 900);
      lastHub = hub;
      // The body's own beat is far slower than the bumps, so it barely follows them.
      const force = 2.2 * (hub - RIDE - body) + 1.1 * (hubSpeed - bodySpeed);
      bodySpeed += force * h;
      body += bodySpeed * h;
    }
    const hub = hubAt(travelled);
    if (!dt) lastHub = hub;
    const squeeze = clamp((RIDE - (hub - body)) / 34, -1, 1);
    flash = ease(flash, clamp(squeeze * 1.25 - 0.15), dt, squeeze > flash ? 18 : 5);

    // Road.
    const surface: Point[] = [];
    for (let x = 0; x <= WIDTH; x += 5) surface.push([x, road(x, travelled)]);
    c.beginPath();
    trace(c, [...surface, [WIDTH, 360], [0, 360]], true);
    c.fillStyle = solid('road');
    c.fill();
    line(1.6);
    c.strokeStyle = ink('soft', 0.95);
    c.beginPath();
    trace(c, surface);
    c.stroke();
    line(1);
    c.strokeStyle = ink('dim');
    c.beginPath();
    for (let x = -(travelled % 24); x < WIDTH; x += 24) trace(c, [[x + 8, road(x + 8, travelled) + 7], [x, road(x, travelled) + 17]]);
    c.stroke();

    // Chassis: a boxed rail with the arm mount and the strut tower.
    const pivot: Point = [HUB_X + ARM * 0.985, body + 76];
    const tower: Point = [HUB_X + 62, body - 36];
    c.fillStyle = solid('chassis');
    c.strokeStyle = ink('soft', 0.95);
    line(1.4);
    c.beginPath();
    trace(
      c,
      [
        [HUB_X - 30, body - 14],
        [HUB_X + 32, body - 14],
        [HUB_X + 44, body - 48],
        [HUB_X + 82, body - 48],
        [HUB_X + 96, body - 14],
        [598, body - 14],
        [598, body + 20],
        [pivot[0] + 30, body + 20],
        [pivot[0] + 15, body + 88],
        [pivot[0] - 15, body + 88],
        [pivot[0] - 32, body + 20],
        [HUB_X + 84, body + 6],
        [HUB_X - 30, body + 6],
      ],
      true,
    );
    c.fill();
    c.stroke();
    line(0.8);
    c.strokeStyle = ink('mid', 0.6);
    c.beginPath();
    for (let x = pivot[0] + 44; x < 590; x += 26) trace(c, [[x, body - 9], [x + 13, body + 15], [x + 26 > 594 ? 594 : x + 26, body - 9]]);
    c.stroke();

    // Wheel: tread, tyre, rim. The angle comes from the distance rolled.
    const angle = travelled / WHEEL;
    c.save();
    c.translate(HUB_X, hub);
    c.fillStyle = solid('tyre');
    c.beginPath();
    c.arc(0, 0, WHEEL - 1, 0, 7);
    c.fill();
    c.rotate(angle);
    line(1);
    c.fillStyle = solid('tread');
    c.beginPath();
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      for (const [r, da] of [
        [WHEEL - 7, -0.075],
        [WHEEL, -0.05],
        [WHEEL, 0.07],
        [WHEEL - 7, 0.045],
      ]) {
        const [x, y] = [Math.cos(a + da) * r, Math.sin(a + da) * r];
        if (da === -0.075) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
    }
    c.fill();
    line(1.3);
    c.strokeStyle = ink('soft', 0.9);
    c.beginPath();
    c.arc(0, 0, WHEEL - 8, 0, 7);
    c.stroke();
    line(2);
    c.beginPath();
    c.arc(0, 0, 32, 0, 7);
    c.stroke();
    line(4.5);
    c.strokeStyle = ink('mid');
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      trace(c, [[Math.cos(a) * 9, Math.sin(a) * 9], [Math.cos(a) * 30, Math.sin(a) * 30]]);
    }
    c.stroke();
    c.restore();

    // Trailing arm: fixed length, so the pivot decides where the hub really sits.
    const drop = clamp((hub - pivot[1]) / ARM, -0.9, 0.9);
    const lean = Math.asin(drop);
    const along = (share: number, off = 0): Point => [
      pivot[0] - Math.cos(lean) * ARM * share - Math.sin(lean) * off,
      pivot[1] + Math.sin(lean) * ARM * share - Math.cos(lean) * off,
    ];
    c.fillStyle = solid('arm');
    c.strokeStyle = ink('pale', 0.9);
    line(1.4);
    c.beginPath();
    trace(c, [along(0, 11), along(0.5, 15), along(1, 9), along(1, -9), along(0.5, -8), along(0, -11)], true);
    c.fill();
    c.stroke();

    // Coil-over strut between the arm and the tower.
    const foot = along(0.64, 13);
    const [dx, dy] = [tower[0] - foot[0], tower[1] - foot[1]];
    const length = Math.hypot(dx, dy);
    if (!rest) rest = length + squeeze * 22;
    const [ux, uy] = [dx / length, dy / length];
    const strut = (distance: number, off: number): Point => [
      foot[0] + ux * distance - uy * off,
      foot[1] + uy * distance + ux * off,
    ];
    const tube = 62;
    glow(c, ...strut(length * 0.55, 0), 62, 0.6 * flash);
    line(4.5);
    c.strokeStyle = ink('pale', 0.95);
    c.beginPath();
    trace(c, [strut(tube - 8, 0), strut(length, 0)]);
    c.stroke();
    c.beginPath();
    trace(c, [strut(3, -7.5), strut(tube, -7.5), strut(tube, 7.5), strut(3, 7.5)], true);
    c.fillStyle = solid('damper');
    c.fill();
    line(1.3);
    c.strokeStyle = ink('soft');
    c.stroke();

    const [low, high] = [20, length - 14];
    line(2.6);
    for (const offset of [low, high]) {
      c.beginPath();
      trace(c, [strut(offset, -20), strut(offset, 20)]);
      c.strokeStyle = ink('soft');
      c.stroke();
    }
    // Fixed number of coils: they close up as the strut shortens.
    const coil = (front: boolean) => {
      c.beginPath();
      for (let i = 0; i < 7; i++) {
        for (let k = 0; k <= 8; k++) {
          const turn = (front ? 0 : Math.PI) + (k / 8) * Math.PI;
          const point = strut(low + ((high - low) * (i + turn / (Math.PI * 2))) / 7, 17 * Math.cos(turn));
          if (k) c.lineTo(...point);
          else c.moveTo(...point);
        }
      }
      c.stroke();
    };
    line(2.2);
    c.strokeStyle = ink('heat', 0.3 + 0.2 * flash);
    coil(false);
    const { outline } = canvasTheme.current;
    if (outline) {
      line(5.4);
      c.strokeStyle = outline;
      coil(true);
    }
    line(3.6);
    c.strokeStyle = flash > 0.55 ? ink('spark') : ink('fill', 0.75 + 0.25 * flash);
    coil(true);

    for (const [jx, jy] of [pivot, along(1), foot, tower] as Point[]) {
      c.fillStyle = solid('joint');
      c.strokeStyle = ink('pale');
      line(1.6);
      c.beginPath();
      c.arc(jx, jy, 5, 0, 7);
      c.fill();
      c.stroke();
    }

    // Road input against chassis motion.
    if (dt) {
      history.push([hub, body + RIDE]);
      if (history.length > 150) history.shift();
    } else if (!history.length) {
      for (let i = 0; i < 150; i++) history.push([hubAt(travelled - (150 - i) * 1.6), hub]);
    }
    const [gx, gy] = [474, 262];
    c.fillStyle = ink('bg', 0.72);
    c.fillRect(gx - 8, gy - 40, 158, 60);
    const level = ROAD - WHEEL - rough * 0.35;
    for (const [index, colour] of [
      [0, ink('mid')],
      [1, ink('heat')],
    ] as const) {
      line(1.5);
      c.strokeStyle = colour;
      c.beginPath();
      history.forEach((point, i) => c.lineTo(gx + (i / 149) * 142, gy - 4 + (point[index] - level) * 0.42));
      c.stroke();
    }
    label('WHEEL', gx, gy - 31, { size: 10 });
    label('CHASSIS', gx + 142, gy - 31, { tone: 'heat', align: 'right', size: 10 });
  };
}
