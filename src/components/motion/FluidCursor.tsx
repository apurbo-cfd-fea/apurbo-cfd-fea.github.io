import { useEffect, useRef } from 'react';
import { useCanvasTheme } from './canvasTheme';
import { onRaiseCursor, useCursorEffects } from './hooks';
import { PHYSICS } from './physicsConfig';

const {
  enabled,
  mode,
  haloSize,
  springStiffness,
  springDamping,
  stretchFactor,
  enableVortexArcs,
  enableClickRipple,
  opacity,
} = PHYSICS.fluidCursor;

const TAU = Math.PI * 2;
const RADIUS = haloSize / 2;
/** Half the canvas: room for a stretched, expanded bubble and the card glow. */
const HALF = Math.ceil(haloSize * 1.6);
/** Longest physics step, in seconds. Keeps the motion identical at 60 and 240 Hz. */
const STEP = 1 / 240;
/** Speed, in px per second, at which the stretch is about two thirds of its maximum. */
const SHEAR_SPEED = 900;
const MAX_STRAIN = Math.log(Math.max(1, stretchFactor));
const RIPPLE_MS = 400;

/** Over yellow surfaces the bubble turns black in both themes. */
const BLACK = [10, 10, 10] as const;

type Surface = 'open' | 'control' | 'card' | 'text';

/** What the bubble eases toward over each kind of surface. */
const LOOK: Record<Surface, { size: number; rim: number; body: number; glow: number; fade: number }> = {
  open: { size: 1, rim: 0.45, body: 0.08, glow: 0, fade: 1 },
  control: { size: 1.35, rim: 0.7, body: 0.04, glow: 0, fade: 1 },
  card: { size: 1.12, rim: 0.4, body: 0.06, glow: 0.07, fade: 1 },
  text: { size: 0.6, rim: 0.4, body: 0.03, glow: 0, fade: 0.45 },
};

const TEXT_FIELDS =
  'textarea, [contenteditable="true"], input:not([type="button"], [type="submit"], [type="reset"], [type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="file"])';
const CONTROLS = 'a, button, [role="button"], select, label, summary, input';

function surfaceUnder(target: EventTarget | null): Surface {
  if (!(target instanceof Element)) return 'open';
  if (target.closest(TEXT_FIELDS)) return 'text';
  // The nearest match wins, so a file link inside a card still counts as a control.
  const nearest = target.closest<HTMLElement>(`[data-fluid="card"], ${CONTROLS}`);
  if (!nearest) return 'open';
  return nearest.dataset.fluid === 'card' ? 'card' : 'control';
}

/** Rendered once in App. Touch devices and reduced motion keep the plain cursor. */
export function FluidCursor() {
  const supported = useCursorEffects() && 'popover' in HTMLElement.prototype;
  return enabled && supported ? <Fluid /> : null;
}

/**
 * React renders this once. After that a single requestAnimationFrame loop moves and
 * redraws everything, and it stops while the pointer is outside the page.
 */
function Fluid() {
  const layer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const core = useRef<HTMLSpanElement>(null);
  const ripples = useRef<HTMLDivElement>(null);
  const theme = useCanvasTheme();

  useEffect(() => {
    const root = document.documentElement;
    const element = layer.current;
    const halo = canvas.current;
    const paint = halo?.getContext('2d');
    if (!element || !halo || !paint) return;
    element.showPopover();

    // Pointer, then the bubble that follows it on a damped spring.
    let pointerX = 0;
    let pointerY = 0;
    let x = 0;
    let y = 0;
    let velocityX = 0;
    let velocityY = 0;

    // Strain as a doubled-angle vector: reversing direction passes smoothly through a circle.
    let strainX = 0;
    let strainY = 0;
    let strainSpeedX = 0;
    let strainSpeedY = 0;

    let size = 1;
    let sizeSpeed = 0;
    let coreSize = 1;
    const look = { ...LOOK.open };

    let surface: Surface = 'open';
    let onYellow = false;
    let blackness = 0;
    let pressed = false;
    let selecting = false;
    let present = false;
    let visibility = 0;

    let frame = 0;
    let last = 0;
    let clock = 0;
    let ratio = 0;

    const step = (dt: number, targetSize: number) => {
      velocityX += (springStiffness * (pointerX - x) - springDamping * velocityX) * dt;
      velocityY += (springStiffness * (pointerY - y) - springDamping * velocityY) * dt;
      x += velocityX * dt;
      y += velocityY * dt;

      // Shear stretches the droplet along its motion; surface tension pulls it round again.
      const speed = Math.hypot(velocityX, velocityY);
      const pull = speed > 1 ? (MAX_STRAIN * (1 - Math.exp(-speed / SHEAR_SPEED))) / speed ** 2 : 0;
      const goalX = pull * (velocityX ** 2 - velocityY ** 2);
      const goalY = pull * 2 * velocityX * velocityY;
      strainSpeedX += (300 * (goalX - strainX) - 24 * strainSpeedX) * dt;
      strainSpeedY += (300 * (goalY - strainY) - 24 * strainSpeedY) * dt;
      strainX += strainSpeedX * dt;
      strainY += strainSpeedY * dt;
      const strain = Math.hypot(strainX, strainY);
      if (strain > MAX_STRAIN) {
        strainX *= MAX_STRAIN / strain;
        strainY *= MAX_STRAIN / strain;
      }

      sizeSpeed += (340 * (targetSize - size) - 26 * sizeSpeed) * dt;
      size += sizeSpeed * dt;
    };

    const draw = () => {
      if (ratio !== window.devicePixelRatio) {
        ratio = window.devicePixelRatio;
        halo.width = halo.height = Math.round(HALF * 2 * ratio);
      }
      // Move the canvas by whole device pixels and draw the remainder, so the rim stays crisp.
      const left = Math.floor((x - HALF) * ratio) / ratio;
      const top = Math.floor((y - HALF) * ratio) / ratio;
      halo.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      paint.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint.clearRect(0, 0, HALF * 2, HALF * 2);
      paint.translate(x - left, y - top);

      const strain = Math.hypot(strainX, strainY);
      const long = Math.exp(strain);
      const short = Math.exp(-strain / 2);
      const mean = (long + short) / 2;
      const half = strain > 1e-4 ? (long - short) / 2 / strain : 0;
      const scaleX = mean + half * strainX;
      const scaleY = mean - half * strainX;
      const shear = half * strainY;
      const radius = RADIUS * size;

      const trace = (from: number, to: number, points: number, scale: number) => {
        paint.beginPath();
        for (let i = 0; i <= points; i++) {
          const angle = from + ((to - from) * i) / points;
          // Surface-tension breathing: at most about 1.3px in total.
          const wobble =
            0.4 * Math.sin(clock * 1.1) +
            0.5 * Math.cos(2 * angle + clock * 0.7) +
            0.35 * Math.cos(3 * angle - clock * 0.9);
          const r = (radius + wobble) * scale;
          const px = r * Math.cos(angle);
          const py = r * Math.sin(angle);
          paint.lineTo(scaleX * px + shear * py, shear * px + scaleY * py);
        }
      };

      // Read on every frame, so the bubble changes with the theme at once.
      const { cursor } = theme.current;
      const mix = (from: number, to: number) => Math.round(from + (to - from) * blackness);
      const tone = cursor.rim.map((value, i) => mix(value, BLACK[i])).join(', ');
      const bodyTone = onYellow ? BLACK.join(', ') : cursor.body.join(', ');
      const bodyBoost = onYellow ? 1 : cursor.bodyBoost;
      const line = (strength: number) => Math.min(1, strength * cursor.rimBoost);

      if (look.glow > 0.002) {
        const glow = paint.createRadialGradient(0, 0, 0, 0, 0, HALF);
        glow.addColorStop(0, `rgba(${bodyTone}, ${look.glow * bodyBoost})`);
        glow.addColorStop(0.5, `rgba(${bodyTone}, ${look.glow * bodyBoost * 0.45})`);
        glow.addColorStop(1, `rgba(${bodyTone}, 0)`);
        paint.fillStyle = glow;
        paint.fillRect(-HALF * 2, -HALF * 2, HALF * 4, HALF * 4);
      }

      const ringOnly = mode === 'vortex-ring';
      trace(0, TAU, 72, 1);
      paint.closePath();
      if (!ringOnly) {
        const body = paint.createRadialGradient(0, 0, 0, 0, 0, radius * long);
        body.addColorStop(0, `rgba(${bodyTone}, ${look.body * bodyBoost})`);
        body.addColorStop(1, `rgba(${bodyTone}, 0)`);
        paint.fillStyle = body;
        paint.fill();
      }
      paint.lineWidth = 1.15;
      paint.strokeStyle = `rgba(${tone}, ${line(look.rim * (ringOnly ? 0.45 : 1))})`;
      paint.stroke();

      // Each swirl is a run of short strokes that fade toward both ends.
      const swirl = (start: number, span: number, scale: number, strength: number) => {
        const pieces = 12;
        for (let i = 0; i < pieces; i++) {
          const from = start + (span * i) / pieces;
          trace(from, from + span / pieces, 3, scale);
          const fade = Math.sin((Math.PI * (i + 0.5)) / pieces);
          paint.strokeStyle = `rgba(${tone}, ${line(strength) * fade})`;
          paint.stroke();
        }
      };
      paint.lineWidth = 1.5;
      if (ringOnly) {
        for (const offset of [0, Math.PI]) {
          swirl(clock * 0.8 + offset, 2.1, 1, 0.85);
          swirl(-clock * 0.55 + offset, 1.5, 0.68, 0.4);
        }
      } else if (enableVortexArcs) {
        for (const offset of [0, Math.PI]) swirl(clock * 0.55 + offset, 1.1, 1, 0.4);
      }

      halo.style.opacity = String(visibility * look.fade * opacity);
      if (core.current) {
        core.current.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) scale(${coreSize})`;
        core.current.style.opacity = String(visibility);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      clock += dt;

      const goal = LOOK[selecting ? 'text' : surface];
      const steps = Math.max(1, Math.ceil(dt / STEP));
      for (let i = 0; i < steps; i++) step(dt / steps, goal.size * (pressed ? 0.88 : 1));

      const ease = 1 - Math.exp(-dt * 14);
      look.rim += (goal.rim - look.rim) * ease;
      look.body += (goal.body - look.body) * ease;
      look.glow += (goal.glow - look.glow) * ease;
      look.fade += (goal.fade - look.fade) * ease;
      coreSize += ((selecting || surface === 'text' ? 0.6 : pressed ? 0.75 : 1) - coreSize) * ease;
      blackness += (Number(onYellow) - blackness) * ease;
      visibility += (Number(present) - visibility) * ease;

      if (!present && visibility < 0.01) visibility = 0;
      draw();
      frame = present || visibility > 0 ? requestAnimationFrame(tick) : 0;
    };

    const inspect = (target: EventTarget | null) => {
      surface = surfaceUnder(target);
      onYellow = target instanceof Element && Boolean(target.closest('[data-yellow]'));
      element.style.color = onYellow ? '#0a0a0a' : 'var(--cursor)';
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!present) {
        present = true;
        if (mode === 'droplet-core') root.classList.add('has-droplet-cursor');
      }
      if (!frame) {
        // Coming back from outside: start on the pointer instead of flying across the page.
        x = pointerX;
        y = pointerY;
        velocityX = velocityY = strainX = strainY = strainSpeedX = strainSpeedY = 0;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    // Fires when the pointer crosses into another element, not on every move.
    const over = (event: PointerEvent) => inspect(event.target);

    // Scrolling, clicking or opening a dialog can change what is under a still pointer.
    let settling = 0;
    const recheck = () => {
      clearTimeout(settling);
      settling = window.setTimeout(() => {
        if (present) inspect(document.elementFromPoint(pointerX, pointerY));
      }, 90);
    };

    const press = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || event.button !== 0) return;
      pressed = true;
      sizeSpeed -= 3;
      if (!enableClickRipple || !ripples.current) return;
      const ring = document.createElement('span');
      ring.className = 'fluid-ripple';
      ripples.current.append(ring);
      const place = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      ring.animate(
        [
          { transform: `${place} scale(0.35)`, opacity: 0.55 },
          { transform: `${place} scale(1)`, opacity: 0 },
        ],
        { duration: RIPPLE_MS, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'forwards' },
      ).onfinish = () => ring.remove();
    };
    const release = () => {
      pressed = false;
      selecting = false;
      recheck();
    };
    const select = () => {
      selecting = pressed && !(document.getSelection()?.isCollapsed ?? true);
    };
    const leave = () => {
      present = false;
      pressed = false;
      root.classList.remove('has-droplet-cursor');
    };
    // The top layer stacks in opening order, so reopen to land above a new dialog.
    const stopRaising = onRaiseCursor(() => {
      element.hidePopover();
      element.showPopover();
      recheck();
    });

    const listeners = new AbortController();
    const passive = { passive: true, signal: listeners.signal };
    window.addEventListener('pointermove', move, passive);
    window.addEventListener('pointerover', over, passive);
    window.addEventListener('pointerdown', press, passive);
    window.addEventListener('pointerup', release, passive);
    window.addEventListener('pointercancel', release, passive);
    window.addEventListener('scroll', recheck, passive);
    window.addEventListener('blur', release, passive);
    document.addEventListener('selectionchange', select, passive);
    root.addEventListener('pointerleave', leave, passive);

    return () => {
      listeners.abort();
      stopRaising();
      clearTimeout(settling);
      cancelAnimationFrame(frame);
      leave();
      element.hidePopover();
    };
  }, [theme]);

  return (
    <div ref={layer} popover="manual" aria-hidden className="cursor-layer">
      <canvas ref={canvas} className="fluid-halo" style={{ width: HALF * 2, height: HALF * 2 }} />
      <div ref={ripples} />
      {mode === 'droplet-core' && <span ref={core} className="fluid-core" />}
    </div>
  );
}
