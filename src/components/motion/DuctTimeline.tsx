import { motion, useInView, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { useRef, type ReactNode } from 'react';

/** The duct is always filled down to this share of the screen height. */
const FRONT = 0.7;

/**
 * Vertical duct that fills with fluid as the page scrolls. `railClass` positions its
 * centreline; give each entry a <Manifold /> at the same x.
 */
export function DuctTimeline({ railClass, children }: { railClass: string; children: ReactNode }) {
  const list = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: list,
    offset: [`start ${FRONT}`, `end ${FRONT}`],
  });
  const level = useSpring(scrollYProgress, { stiffness: 210, damping: 34, restDelta: 0.0005 });
  // The column slides down inside the duct, so its rounded front is never stretched.
  const y = useTransform(level, (value) => `${((reduced ? 1 : value) - 1) * 100}%`);

  return (
    <ol ref={list} className="relative">
      <span
        aria-hidden
        className={`absolute inset-y-0 w-[9px] -translate-x-1/2 overflow-clip rounded-full border border-line-strong bg-bg ${railClass}`}
      >
        <motion.span
          className="absolute inset-0 rounded-b-full bg-[linear-gradient(to_top,var(--heat-front),#f5c518_4rem)]"
          style={{ y }}
        />
      </span>
      {children}
    </ol>
  );
}

/** Junction on the duct. Fluid wells up inside it once the front arrives, and drains on the way back. */
export function Manifold({ className = '' }: { className?: string }) {
  const node = useRef<HTMLSpanElement>(null);
  // Open-ended at the top: a junction that has scrolled past stays filled.
  const reached = useInView(node, { margin: `99999px 0px -${(1 - FRONT) * 100}% 0px` });
  const spring = { type: 'spring', stiffness: 150, damping: 17 } as const;

  return (
    <span ref={node} aria-hidden className={`absolute size-[19px] -translate-x-1/2 ${className}`}>
      <motion.span
        className="absolute -inset-3.5 rounded-full bg-[radial-gradient(circle,rgb(var(--heat-rgb)/0.42),transparent_68%)]"
        initial={false}
        animate={{ opacity: reached ? 1 : 0, scale: reached ? 1 : 0.3 }}
        transition={spring}
      />
      <span className="absolute inset-0 rounded-full border border-line-strong bg-bg" />
      <motion.span
        className="absolute inset-[3px] rounded-full bg-yellow"
        initial={false}
        animate={{ scale: reached ? 1 : 0 }}
        transition={spring}
      />
    </span>
  );
}
