import { motion, useInView, useSpring } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';
import { MOTION } from './config';
import { useCursorEffects } from './hooks';

const { reach, strength, maxShift, spring } = MOTION.magnet;

const limit = (value: number) => Math.max(-maxShift, Math.min(maxShift, value));

/** Pulls its child toward a nearby pointer and snaps it back on a spring. */
export function Magnetic({ children }: { children: ReactNode }) {
  const slot = useRef<HTMLSpanElement>(null);
  const onScreen = useInView(slot);
  const active = useCursorEffects() && onScreen;
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);

  useEffect(() => {
    if (!active) return;

    const move = (event: PointerEvent) => {
      const box = slot.current?.getBoundingClientRect();
      if (!box || event.pointerType === 'touch') return;
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const outside = Math.hypot(
        Math.max(Math.abs(dx) - box.width / 2, 0),
        Math.max(Math.abs(dy) - box.height / 2, 0),
      );
      const near = outside < reach;
      x.set(near ? limit(dx * strength) : 0);
      y.set(near ? limit(dy * strength) : 0);
    };
    const release = () => {
      x.set(0);
      y.set(0);
    };

    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', release);
    return () => {
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', release);
      release();
    };
  }, [active, x, y]);

  return (
    <span ref={slot} className="inline-flex">
      <motion.span className="inline-flex" style={{ x, y }}>
        {children}
      </motion.span>
    </span>
  );
}
