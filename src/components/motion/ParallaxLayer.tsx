import { motion, useReducedMotion, useTransform, type MotionValue } from 'framer-motion';
import type { ReactNode } from 'react';

interface ParallaxLayerProps {
  /** 0 to 1, from useScroll on the section that holds the layers. */
  progress: MotionValue<number>;
  /** Px travelled over that range. Larger means the layer seems further away. */
  distance: number;
  className?: string;
  children: ReactNode;
}

export function ParallaxLayer({ progress, distance, className, children }: ParallaxLayerProps) {
  const reduced = useReducedMotion();
  const y = useTransform(progress, [0, 1], [0, reduced ? 0 : distance]);

  return (
    <motion.div className={className} style={{ y }}>
      {children}
    </motion.div>
  );
}
