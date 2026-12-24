import { motion, useMotionValue, useSpring, useTransform, wrap } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { MOTION } from './config';
import { useCursorEffects } from './hooks';

const { cell, light, spring } = MOTION.grid;

/**
 * CAD grid that lights up around the pointer. Fills its parent and listens on the
 * nearest <section>.
 *
 * The lit grid lives in a small window that follows the pointer, while its lines are
 * shifted back by the same amount (modulo one cell) so they stay locked to the grid
 * underneath. Only transforms and opacity ever change.
 */
export function GridSpotlight({ className = '' }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const enabled = useCursorEffects();

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, spring);
  const y = useSpring(pointerY, spring);
  const opacity = useSpring(0, { stiffness: 220, damping: 34 });

  const left = useTransform(x, (value) => value - light / 2);
  const top = useTransform(y, (value) => value - light / 2);
  const gridX = useTransform(left, (value) => -wrap(0, cell, value));
  const gridY = useTransform(top, (value) => -wrap(0, cell, value));

  useEffect(() => {
    const area = host.current?.closest('section');
    if (!enabled || !area) return;

    let inside = false;
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !host.current) return;
      const box = host.current.getBoundingClientRect();
      pointerX.set(event.clientX - box.left);
      pointerY.set(event.clientY - box.top);
      if (!inside) {
        // Appear under the pointer instead of flying in from the last position.
        inside = true;
        x.jump(pointerX.get());
        y.jump(pointerY.get());
        opacity.set(1);
      }
    };
    const leave = () => {
      inside = false;
      opacity.set(0);
    };

    area.addEventListener('pointermove', move);
    area.addEventListener('pointerleave', leave);
    return () => {
      area.removeEventListener('pointermove', move);
      area.removeEventListener('pointerleave', leave);
      leave();
    };
  }, [enabled, opacity, pointerX, pointerY, x, y]);

  return (
    <div
      ref={host}
      aria-hidden
      className={`cad-grid pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {enabled && (
        <motion.div
          className="absolute top-0 left-0 overflow-hidden [mask-image:radial-gradient(circle,#000_10%,transparent_68%)]"
          style={{ x: left, y: top, opacity, width: light, height: light }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle,var(--glow),transparent_62%)]" />
          <motion.div
            className="cad-grid-lit absolute top-0 left-0"
            style={{ x: gridX, y: gridY, width: light + cell, height: light + cell }}
          />
        </motion.div>
      )}
    </div>
  );
}
