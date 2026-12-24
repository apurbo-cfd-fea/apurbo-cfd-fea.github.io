import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { sectionCode, type SectionId } from '../lib/sections';
import { MOTION } from './motion/config';
import { GridSpotlight } from './motion/GridSpotlight';
import { reveal } from './motion/Reveal';

interface SectionProps {
  id: SectionId;
  title: string;
  /** Sits opposite the title: a badge, a set of controls or a figure. */
  aside?: ReactNode;
  band?: boolean;
  /** Adds the CAD grid that warms under the pointer. */
  grid?: boolean;
  children: ReactNode;
}

export function Section({ id, title, aside, band = false, grid = false, children }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`relative overflow-x-clip ${band ? 'border-y border-line bg-band' : ''}`}
    >
      {grid && <GridSpotlight />}
      <div className="shell relative py-16 lg:py-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-6 lg:mb-12">
          <motion.div {...reveal()} className="group/title">
            <p className="font-mono text-sm font-bold text-accent">{sectionCode(id)}</p>
            <h2
              id={`${id}-title`}
              className="mt-2 text-[2.125rem] leading-[1.06] font-extrabold tracking-[-0.03em] lg:text-[3.25rem]"
            >
              {title}
            </h2>
            {/* Heat conducting both ways along a bar: partly on entering, fully on hover. */}
            <motion.span
              aria-hidden
              className="mt-3 block h-[3px]"
              initial={{ scaleX: 0, opacity: 0 }}
              whileInView={{ scaleX: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.1, ease: MOTION.reveal.ease, delay: 0.15 }}
            >
              <span className="heat-bar" />
            </motion.span>
          </motion.div>
          {aside}
        </div>
        {children}
      </div>
    </section>
  );
}
