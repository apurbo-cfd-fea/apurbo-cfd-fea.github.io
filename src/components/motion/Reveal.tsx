import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { MOTION } from './config';

const { duration, distance, stagger, ease } = MOTION.reveal;

/**
 * Spread on any motion element for the standard entrance: <motion.li {...reveal(index)}>.
 * `order` staggers neighbours. Pass tall for cards near screen height: they start as soon
 * as any part shows, so they can never stay hidden on a phone.
 */
export const reveal = (order = 0, tall = false) => ({
  initial: { opacity: 0, y: distance },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: tall ? ('some' as const) : 0.15 },
  transition: { duration, ease, delay: order * stagger },
});

interface RevealProps {
  order?: number;
  className?: string;
  children: ReactNode;
}

export function Reveal({ order, className, children }: RevealProps) {
  return (
    <motion.div className={className} {...reveal(order)}>
      {children}
    </motion.div>
  );
}
