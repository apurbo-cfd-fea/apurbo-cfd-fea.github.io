import { ease } from '../useCanvasScene';
import { arrow, clamp, glow, ink, mix, solid, trace, trim, WIDTH, type Point, type Visual } from './kit';

const CART = 214;
const WHEEL = 17;
/** Half the distance between the axles. */
const BASE = 38;
const WAVE = (Math.PI * 2) / 470;
const GROUND = 236;
const PULSE = 30;

/**
 * Cart following a person over a slope. Its pitch comes from the ground under both wheels
 * and sets the motor duty cycle: wider pulses uphill, narrow ones while braking downhill.
 */
export function createAssistiveCart(): Visual {
  let travelled = 330;
  let steep = 25;
  let gap = 176;

  return ({ c, t, dt, on, x: px, y: py, line, label }) => {
    travelled += 52 * dt;
    steep = ease(steep, mix(25, 8 + 34 * (1 - clamp((py - 50) / 230)), clamp(on)), dt, 4);
    gap = ease(gap, mix(176 + 12 * Math.sin(t * 0.6), clamp(px - CART, 128, 350), clamp(on)), dt, 3);

    const ground = (x: number) =>
      GROUND - steep * Math.sin((x - CART + travelled) * WAVE) - steep * 0.16 * Math.sin((x - CART + travelled) * WAVE * 2.3);
    const slope = (x: number) => (ground(x + 3) - ground(x - 3)) / 6;

    // Ground.
    const surface: Point[] = [];
    for (let x = 0; x <= WIDTH; x += 8) surface.push([x, ground(x)]);
    c.beginPath();
    trace(c, [...surface, [WIDTH, 300], [0, 300]], true);
    const soil = c.createLinearGradient(0, 200, 0, 296);
    soil.addColorStop(0, ink('soil', 0.75));
    soil.addColorStop(1, ink('soil', 0));
    c.fillStyle = soil;
    c.fill();
    line(1.5);
    c.strokeStyle = ink('soft', 0.9);
    c.beginPath();
    trace(c, surface);
    c.stroke();
    line(1);
    c.strokeStyle = ink('dim', 0.9);
    c.beginPath();
    for (let x = -((travelled % 26) + 26); x < WIDTH; x += 26) trace(c, [[x + 8, ground(x + 8) + 5], [x, ground(x) + 13]]);
    c.stroke();

    // Cart pose from its two contact points.
    const [rear, front] = [ground(CART - BASE), ground(CART + BASE)];
    const pitch = Math.atan2(front - rear, BASE * 2);
    const uphill = clamp(-pitch / 0.34, -1, 1);
    const braking = clamp(-uphill);
    const [cos, sin] = [Math.cos(pitch), Math.sin(pitch)];
    const [ox, oy] = [CART + sin * WHEEL, (rear + front) / 2 - cos * WHEEL];
    /** Cart coordinates: x forward, y up from the axles. */
    const on2 = (x: number, y: number): Point => [ox + x * cos + y * sin, oy + x * sin - y * cos];

    c.beginPath();
    trace(c, [on2(-54, 8), on2(52, 8), on2(52, 19), on2(-54, 19)], true);
    c.fillStyle = solid('deck');
    c.fill();
    line(1.3);
    c.strokeStyle = ink('soft');
    c.stroke();
    c.beginPath();
    trace(c, [on2(-40, 19), on2(34, 19), on2(42, 62), on2(-46, 62)], true);
    c.fillStyle = solid('basket');
    c.fill();
    c.stroke();
    line(0.8);
    c.strokeStyle = ink('mid', 0.7);
    c.beginPath();
    for (let i = 1; i < 7; i++) trace(c, [on2(-40 + i * 10.6, 19), on2(-46 + i * 12.6, 62)]);
    for (const h of [33, 47]) trace(c, [on2(-42 - h * 0.05, h), on2(36 + h * 0.1, h)]);
    c.stroke();
    line(2.4);
    c.strokeStyle = ink('soft');
    c.beginPath();
    trace(c, [on2(-48, 12), on2(-60, 84), on2(-76, 88)]);
    c.stroke();
    // Ultrasonic sensor and controller.
    c.fillStyle = ink('fill');
    c.beginPath();
    trace(c, [on2(52, 22), on2(59, 22), on2(59, 33), on2(52, 33)], true);
    c.fill();
    trim(c, line);
    c.fillStyle = solid('housing');
    c.strokeStyle = ink('heat', 0.9);
    line(1.2);
    c.beginPath();
    trace(c, [on2(-10, 26), on2(8, 26), on2(8, 38), on2(-10, 38)], true);
    c.fill();
    c.stroke();

    // Wheels roll without slipping; the brake warms them downhill.
    for (const side of [-1, 1]) {
      const [wx, wy] = on2(side * BASE, 0);
      glow(c, wx, wy, 34, 0.55 * braking);
      c.fillStyle = solid('wheel');
      c.beginPath();
      c.arc(wx, wy, WHEEL, 0, 7);
      c.fill();
      line(3.4);
      c.strokeStyle = braking > 0.15 ? ink('heat', 0.45 + 0.5 * braking) : ink('soft', 0.95);
      c.stroke();
      line(1.2);
      c.strokeStyle = ink('soft', 0.8);
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const angle = travelled / WHEEL + (i / 5) * Math.PI * 2;
        trace(c, [[wx, wy], [wx + Math.cos(angle) * (WHEEL - 3), wy + Math.sin(angle) * (WHEEL - 3)]]);
      }
      c.stroke();
      c.fillStyle = ink('pale');
      c.beginPath();
      c.arc(wx, wy, 2.6, 0, 7);
      c.fill();
    }

    // The person ahead, walking at the cart's speed.
    const person = CART + gap;
    const stride = (travelled / 34) * Math.PI;
    const feet = ground(person);
    const hip: Point = [person, feet - 34];
    line(3.2);
    c.strokeStyle = ink('pale', 0.9);
    c.beginPath();
    for (const phase of [0, Math.PI]) {
      const swing = Math.sin(stride + phase);
      const lift = Math.max(0, Math.cos(stride + phase)) * 5;
      const foot: Point = [person + swing * 14, ground(person + swing * 14) - lift];
      trace(c, [hip, [(hip[0] + foot[0]) / 2 + 3.5, (hip[1] + foot[1]) / 2], foot]);
    }
    const shoulder: Point = [person + 2, feet - 62];
    trace(c, [hip, shoulder]);
    trace(c, [shoulder, [person + 2 - Math.sin(stride) * 11, feet - 42]]);
    trace(c, [shoulder, [person + 2 + Math.sin(stride) * 11, feet - 42]]);
    c.stroke();
    c.fillStyle = ink('fill');
    c.beginPath();
    c.arc(person + 3, feet - 74, 7, 0, 7);
    c.fill();
    trim(c, line);

    // Sound pulses out to the person, and the measured distance.
    const [sx, sy] = on2(61, 27);
    const away = Math.atan2(feet - 40 - sy, person - sx);
    const span = Math.max(30, Math.hypot(person - sx, feet - 40 - sy) - 16);
    line(1.6);
    for (let i = 0; i < 4; i++) {
      const share = (((t * 0.75 + i / 4) % 1) + 1) % 1;
      c.strokeStyle = ink('heat', 0.75 * Math.sin(share * Math.PI));
      c.beginPath();
      c.arc(sx, sy, 8 + share * (span - 8), away - 0.3, away + 0.3);
      c.stroke();
    }
    const rule = Math.min(ground(CART + gap / 2), feet, sy) - 66;
    line(1);
    if (gap > 120) {
      arrow(c, (sx + person) / 2 - 10, rule, sx + 2, rule, ink('soft', 0.75), 6);
      arrow(c, (sx + person) / 2 + 10, rule, person - 2, rule, ink('soft', 0.75), 6);
      label('d', (sx + person) / 2, rule, { align: 'center', tone: 'pale' });
    }

    // Tilt from the IMU.
    const [ix, iy] = [548, 46];
    label('MPU6050', ix, iy - 22, { align: 'center' });
    line(1);
    c.strokeStyle = ink('dim');
    c.beginPath();
    trace(c, [[ix - 42, iy], [ix + 42, iy]]);
    c.stroke();
    line(2);
    c.strokeStyle = ink('heat');
    c.beginPath();
    trace(c, [[ix - 34 * cos, iy - 34 * sin], [ix + 34 * cos, iy + 34 * sin]]);
    c.stroke();
    const degrees = Math.round((-pitch * 180) / Math.PI);
    label(`θ ${degrees > 0 ? '+' : ''}${degrees}°`, ix, iy + 20, { align: 'center', tone: 'pale' });

    // PWM ribbon under the ground: each pulse takes its width from the slope above it.
    const [low, high] = [338, 312];
    const wave: Point[] = [];
    const filled = new Path2D();
    for (let x = -((travelled % PULSE) + PULSE); x < WIDTH; x += PULSE) {
      const duty = clamp(0.5 - slope(x + PULSE / 2) * 1.35, 0.1, 0.9);
      wave.push([x, low], [x, high], [x + PULSE * duty, high], [x + PULSE * duty, low]);
      filled.rect(x, high, PULSE * duty, low - high);
    }
    for (const past of [true, false]) {
      c.save();
      c.beginPath();
      c.rect(past ? 0 : CART, 300, past ? CART : WIDTH - CART, 50);
      c.clip();
      c.fillStyle = ink('glow', past ? 0.16 : 0.04);
      c.fill(filled);
      line(1.5);
      c.strokeStyle = past ? ink('heat', 0.95) : ink('mid', 0.6);
      c.beginPath();
      trace(c, wave);
      c.stroke();
      c.restore();
    }
    line(1);
    c.setLineDash([2, 4]);
    c.strokeStyle = ink('soft', 0.6);
    c.beginPath();
    trace(c, [[CART, Math.max(rear, front) + 14], [CART, 344]]);
    c.stroke();
    c.setLineDash([]);
    const mode = braking > 0.2 ? 'PWM · BRAKE' : uphill > 0.2 ? 'PWM · ASSIST' : 'PWM · CRUISE';
    c.fillStyle = ink('bg', 0.85);
    c.fillRect(WIDTH - 122, 290, 112, 17);
    label(mode, WIDTH - 20, 299, { align: 'right', tone: 'pale' });
  };
}
