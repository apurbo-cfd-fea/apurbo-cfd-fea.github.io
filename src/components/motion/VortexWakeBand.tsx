import { useScroll, useSpring, useVelocity, type MotionValue } from 'framer-motion';
import { useCallback, useEffect, useRef } from 'react';
import { useCursorEffects } from './hooks';
import { PHYSICS } from './physicsConfig';
import { ease, useCanvasScene, type Scene } from './useCanvasScene';

const { enabled, height: bandHeight, flowSpeed, sheddingRate, swirl, scrollBoost, steer, opacity } =
  PHYSICS.vortexWake;

type Body = 'cylinder' | 'airfoil';

interface Pointer {
  x: number;
  y: number;
  inside: boolean;
}

interface Streak {
  x: number;
  y: number;
  /** Released from the body itself, so it rolls up into the vortices. */
  dye: boolean;
  /** x0, y0, x1, y1 ... oldest first. */
  points: number[];
}

/** Longest simulation step, in seconds. */
const STEP = 0.03;
/** Seconds between two points of a streakline. */
const RELEASE = 0.075;

/**
 * Kármán street as streaklines. The velocity field is potential flow round the body plus
 * alternating decaying vortices carried downstream, and dye released near the body is
 * advected through it, so the swirls come from the flow instead of being drawn.
 */
function createWake(body: Body, pointer: Pointer, scrollSpeed: MotionValue<number>): Scene {
  // Radius the flow sees, half-distance between the two vortex rows, and where they leave.
  const radius = body === 'cylinder' ? 11 : 6;
  const row = body === 'cylinder' ? 11 : 8;
  const trailing = body === 'cylinder' ? radius : 26;

  let builtFor = 0;
  let centerX = 0;
  const centerY = bandHeight / 2;
  let vortices: { x: number; y: number; spin: number; age: number }[] = [];
  let streaks: Streak[] = [];
  let phase = 0;
  let side = 1;
  let release = 0;
  let bend = 0;
  let near = 0;
  let boost = 0;

  const advance = (dt: number, width: number) => {
    phase += dt * sheddingRate * 2;
    while (phase > 1) {
      phase--;
      side = -side;
      // Upper row (side -1) turns clockwise on screen, lower row anticlockwise.
      vortices.push({ x: centerX + trailing + 4, y: centerY + side * row, spin: -side, age: 0 });
    }
    for (const vortex of vortices) {
      vortex.age += dt;
      vortex.x += flowSpeed * 0.86 * dt;
    }
    while (vortices.length && vortices[0].x > width + 120) vortices.shift();

    release += dt;
    while (release > RELEASE) {
      release -= RELEASE;
      for (const streak of streaks) streak.points.push(streak.x, streak.y);
    }

    for (const { points } of streaks) {
      for (let i = 0; i < points.length; i += 2) {
        const dx = points[i] - centerX;
        const dy = points[i + 1] - centerY;
        const r2 = Math.max(dx * dx + dy * dy, radius * radius);
        const shape = (radius * radius) / (r2 * r2);
        let u = flowSpeed * (1 - shape * (dx * dx - dy * dy));
        let v = -2 * flowSpeed * shape * dx * dy;
        for (const vortex of vortices) {
          const ax = points[i] - vortex.x;
          if (ax > 90 || ax < -90) continue;
          const ay = points[i + 1] - vortex.y;
          const a2 = ax * ax + ay * ay + 0.01;
          const core = 70 + vortex.age * 9;
          const grown = Math.min(1, vortex.age * 1.6) * Math.exp(-vortex.age / 16);
          const spin = (swirl * flowSpeed * 11 * vortex.spin * grown * (1 - Math.exp(-a2 / core))) / a2;
          u -= spin * ay;
          v += spin * ax;
        }
        points[i] += u * dt;
        points[i + 1] += v * dt;
      }
      let gone = 0;
      while (gone < points.length && points[gone] > width + 30) gone += 2;
      if (gone) points.splice(0, gone);
    }
  };

  const build = (width: number) => {
    builtFor = width;
    centerX = Math.max(46, Math.min(width * 0.13, 190));
    vortices = [];
    const lip = body === 'cylinder' ? radius + 1.5 : 2;
    const lipX = centerX + (body === 'cylinder' ? 2 : trailing);
    streaks = [
      ...[-34, -25, -17, 17, 25, 34].map((offset) => ({ x: -4, y: centerY + offset, dye: false, points: [] })),
      ...[-lip - 3, -lip, lip, lip + 3].map((offset) => ({ x: lipX, y: centerY + offset, dye: true, points: [] })),
    ];
    // Start with the street already developed across the band.
    const seconds = Math.min(26, (width * 1.15) / flowSpeed);
    for (let t = 0; t < seconds; t += 0.06) advance(0.06, width);
  };

  return ({ paint, width, dt, still, tone }) => {
    if (Math.abs(builtFor - width) > 1) build(width);

    if (dt) {
      const fast = Math.min(1, Math.abs(scrollSpeed.get()) / 2400);
      boost = ease(boost, fast * scrollBoost, dt, 6);
      const time = dt * (1 + boost);
      const steps = Math.ceil(time / STEP);
      for (let i = 0; i < steps; i++) advance(time / steps, width);
      near = ease(near, pointer.inside ? 1 : 0, dt, 6);
      const aim = pointer.inside ? (pointer.y - centerY) / centerY : 0;
      bend = ease(bend, Math.max(-1, Math.min(1, aim)) * steer, dt, 4);
    }
    if (still) bend = near = 0;

    // The pointer turns the plume: nothing at the body, full deflection downstream.
    const lean = (x: number) => (x > centerX ? bend * (1 - Math.exp((centerX - x) / 170)) : 0);

    const traceStreaks = (dye: boolean) => {
      paint.beginPath();
      for (const streak of streaks) {
        const { points } = streak;
        if (streak.dye !== dye || points.length < 6) continue;
        paint.moveTo(points[0], points[1] + lean(points[0]));
        for (let i = 2; i < points.length - 2; i += 2) {
          const x = points[i];
          const y = points[i + 1] + lean(x);
          const nextX = points[i + 2];
          const nextY = points[i + 3] + lean(nextX);
          paint.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
        }
        paint.lineTo(streak.x, streak.y + lean(streak.x));
      }
    };

    const fade = (color: string, peak: number) => {
      const along = paint.createLinearGradient(0, 0, width, 0);
      along.addColorStop(0, `rgba(${color}, 0)`);
      along.addColorStop(Math.min(0.9, centerX / width), `rgba(${color}, ${peak})`);
      along.addColorStop(0.92, `rgba(${color}, ${peak * 0.3})`);
      along.addColorStop(1, `rgba(${color}, 0)`);
      return along;
    };

    paint.lineJoin = 'round';
    paint.lineWidth = 1;
    traceStreaks(false);
    paint.strokeStyle = fade(tone.graphite, Math.min(1, opacity * 0.9 * tone.lineBoost));
    paint.stroke();
    traceStreaks(true);
    paint.lineWidth = 1.15;
    paint.strokeStyle = fade(tone.line, Math.min(1, opacity * 0.8 * tone.lineBoost));
    paint.stroke();

    if (near > 0.01) {
      const light = paint.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 150);
      light.addColorStop(0, `rgba(${tone.line}, ${0.8 * near})`);
      light.addColorStop(1, `rgba(${tone.line}, 0)`);
      paint.strokeStyle = light;
      paint.stroke();
      traceStreaks(false);
      paint.stroke();
    }

    // The body itself.
    paint.save();
    paint.translate(centerX, centerY);
    paint.beginPath();
    if (body === 'cylinder') {
      paint.arc(0, 0, radius, 0, 7);
    } else {
      paint.rotate((bend / 16) * 0.22);
      // Symmetric NACA 0018 section, 52px chord.
      const half = (x: number) =>
        5 * 0.18 * 52 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
      for (let i = 0; i <= 24; i++) paint.lineTo(-26 + (52 * i) / 24, -half(i / 24));
      for (let i = 24; i >= 0; i--) paint.lineTo(-26 + (52 * i) / 24, half(i / 24));
      paint.closePath();
    }
    paint.fillStyle = `rgba(${tone.graphite}, 0.35)`;
    paint.fill();
    paint.strokeStyle = `rgba(${tone.line}, 0.75)`;
    paint.lineWidth = 1.2;
    paint.stroke();
    paint.restore();

    return true;
  };
}

/** Low divider between two sections. Decorative, so it is hidden from screen readers. */
export function VortexWakeBand({ body = 'cylinder' }: { body?: Body }) {
  return enabled ? <Band body={body} /> : null;
}

function Band({ body }: { body: Body }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<Pointer>({ x: 0, y: 0, inside: false });
  const interactive = useCursorEffects();
  const { scrollY } = useScroll();
  const scrollSpeed = useSpring(useVelocity(scrollY), { stiffness: 160, damping: 28 });

  useCanvasScene(
    canvas,
    useCallback(() => createWake(body, pointer.current, scrollSpeed), [body, scrollSpeed]),
  );

  useEffect(() => {
    const band = canvas.current?.parentElement;
    const state = pointer.current;
    if (!band || !interactive) return;
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const box = band.getBoundingClientRect();
      state.x = event.clientX - box.left;
      state.y = event.clientY - box.top;
      state.inside = true;
    };
    const leave = () => {
      state.inside = false;
    };
    band.addEventListener('pointermove', move, { passive: true });
    band.addEventListener('pointerleave', leave);
    return () => {
      band.removeEventListener('pointermove', move);
      band.removeEventListener('pointerleave', leave);
      leave();
    };
  }, [interactive]);

  return (
    <div aria-hidden className="relative overflow-clip bg-bg" style={{ height: bandHeight }}>
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </div>
  );
}
