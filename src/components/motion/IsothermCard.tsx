import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';
import { useCursorEffects } from './hooks';
import { PHYSICS } from './physicsConfig';

const { enabled: heatEnabled, intensity, size, diffusion } = PHYSICS.isotherm;
const { enabled: tiltEnabled, maxDegrees, spring } = PHYSICS.tilt;

/**
 * Heat spreading from the pointer as soft concentric isotherms. Place it inside a
 * `relative` element: it covers that element and reads the pointer from it, or from the
 * element one level further out with `outer`. `open` lets the heat spread past the edges,
 * for content without a frame.
 */
export function Isotherm({ outer = false, open = false }: { outer?: boolean; open?: boolean }) {
  const layer = useRef<HTMLSpanElement>(null);
  const enabled = useCursorEffects() && heatEnabled;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  // One slow spring drives strength and radius, so heat diffuses outward and cools again.
  const heat = useSpring(0, diffusion);
  const opacity = useTransform(heat, (value) => Math.max(0, value) * intensity);
  const scale = useTransform(heat, [0, 1], [0.3, 1]);

  useEffect(() => {
    const parent = layer.current?.parentElement;
    const area = outer ? parent?.parentElement : parent;
    if (!enabled || !area) return;

    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const box = area.getBoundingClientRect();
      x.set(event.clientX - box.left - size / 2);
      y.set(event.clientY - box.top - size / 2);
      heat.set(1);
    };
    const leave = () => heat.set(0);
    area.addEventListener('pointermove', move, { passive: true });
    area.addEventListener('pointerleave', leave);
    return () => {
      area.removeEventListener('pointermove', move);
      area.removeEventListener('pointerleave', leave);
      leave();
    };
  }, [enabled, heat, outer, x, y]);

  if (!enabled) return null;
  return (
    <span
      ref={layer}
      aria-hidden
      className={`pointer-events-none absolute inset-0 rounded-[inherit] ${open ? '' : 'overflow-clip'}`}
    >
      <motion.span
        className="isotherms absolute top-0 left-0 rounded-full"
        style={{ x, y, scale, opacity, width: size, height: size }}
      />
    </span>
  );
}

interface IsothermCardProps {
  className?: string;
  children: ReactNode;
}

/**
 * Card that warms under the pointer and tilts gently toward it.
 * The tilt reads the pointer from the PARENT element, which stays flat: a card listening
 * to itself would tilt out from under the pointer near its edges and flicker.
 */
export function IsothermCard({ className = '', children }: IsothermCardProps) {
  const card = useRef<HTMLDivElement>(null);
  const enabled = useCursorEffects() && tiltEnabled;
  const rotateX = useSpring(0, spring);
  const rotateY = useSpring(0, spring);

  useEffect(() => {
    const area = card.current?.parentElement;
    if (!enabled || !area) return;

    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const box = area.getBoundingClientRect();
      rotateX.set((0.5 - (event.clientY - box.top) / box.height) * 2 * maxDegrees);
      rotateY.set(((event.clientX - box.left) / box.width - 0.5) * 2 * maxDegrees);
    };
    const leave = () => {
      rotateX.set(0);
      rotateY.set(0);
    };
    area.addEventListener('pointermove', move, { passive: true });
    area.addEventListener('pointerleave', leave);
    return () => {
      area.removeEventListener('pointermove', move);
      area.removeEventListener('pointerleave', leave);
      leave();
    };
  }, [enabled, rotateX, rotateY]);

  return (
    <motion.div
      ref={card}
      className={`relative ${className}`}
      style={enabled ? { rotateX, rotateY, transformPerspective: 1100 } : undefined}
    >
      {children}
      <Isotherm outer />
    </motion.div>
  );
}
