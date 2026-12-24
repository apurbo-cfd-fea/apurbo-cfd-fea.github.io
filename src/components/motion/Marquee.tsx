import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
} from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';
import { MOTION } from './config';

const { boost: maxBoost, fastScroll } = MOTION.ticker;

/** Enough copies to fill an ultra-wide screen while one copy scrolls out. */
const COPIES = 4;

interface MarqueeProps {
  /** Px per second at rest. */
  speed: number;
  paused: boolean;
  /** One full run of items. It is repeated to make the loop. */
  children: ReactNode;
}

/** Endless strip: faster when the page scrolls fast, reversed when it scrolls up. */
export function Marquee({ speed, paused, children }: MarqueeProps) {
  const view = useRef<HTMLDivElement>(null);
  const run = useRef<HTMLDivElement>(null);
  const runWidth = useRef(0);
  const onScreen = useInView(view);
  const reduced = useReducedMotion();

  const { scrollY } = useScroll();
  const scrollSpeed = useSpring(useVelocity(scrollY), { stiffness: 400, damping: 50 });
  const boost = useTransform(scrollSpeed, [-fastScroll, 0, fastScroll], [maxBoost, 0, maxBoost]);

  // Direction and pause are springs too, so the strip eases through zero, never snaps.
  const direction = useSpring(1, { stiffness: 160, damping: 26 });
  const flow = useSpring(1, { stiffness: 160, damping: 26 });
  const x = useMotionValue(0);

  useMotionValueEvent(scrollSpeed, 'change', (velocity) => {
    if (Math.abs(velocity) > 60) direction.set(velocity < 0 ? -1 : 1);
  });

  useEffect(() => flow.set(paused ? 0 : 1), [flow, paused]);

  useEffect(() => {
    if (!run.current) return;
    const observer = new ResizeObserver(([entry]) => {
      runWidth.current = entry.contentRect.width;
    });
    observer.observe(run.current);
    return () => observer.disconnect();
  }, []);

  useAnimationFrame((_, delta) => {
    if (reduced || !onScreen || !runWidth.current) return;
    const step = speed * (1 + boost.get()) * direction.get() * flow.get() * (delta / 1000);
    if (step) x.set(wrap(-runWidth.current, 0, x.get() - step));
  });

  return (
    <div
      ref={view}
      className={`ticker-fade min-w-0 flex-1 [scrollbar-width:none] ${reduced ? 'overflow-x-auto' : 'overflow-clip'}`}
    >
      <motion.div className="flex h-full w-max will-change-transform" style={{ x }}>
        {Array.from({ length: reduced ? 1 : COPIES }, (_, copy) => (
          <div key={copy} ref={copy ? undefined : run} aria-hidden={copy > 0} className="flex flex-none">
            {children}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
