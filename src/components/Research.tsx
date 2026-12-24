import { motion } from 'framer-motion';
import { Layers, Thermometer, Triangle, Waves, Wind, type LucideIcon } from 'lucide-react';
import { portfolio } from '../data/portfolioData';
import { twoDigits } from '../lib/sections';
import type { ResearchIcon } from '../types';
import { CompositeLaminateStack } from './motion/CompositeLaminateStack';
import { IsothermCard } from './motion/IsothermCard';
import { reveal } from './motion/Reveal';
import { Section } from './Section';

const ICONS: Record<ResearchIcon, LucideIcon> = {
  thermo: Thermometer,
  cfd: Wind,
  fea: Triangle,
  composite: Layers,
  fsi: Waves,
};

export function Research() {
  return (
    <Section
      id="research"
      title="Research interests"
      grid
      aside={<CompositeLaminateStack className="mx-auto w-64 sm:mr-0 sm:w-72 lg:-mt-14" />}
    >
      <ul className="grid gap-3 sm:grid-cols-6 lg:grid-cols-5">
        {portfolio.researchInterests.map(({ icon, title, note }, index) => {
          const Icon = ICONS[icon];
          return (
            <motion.li
              key={title}
              {...reveal(index)}
              className={`lg:col-span-1 ${index < 3 ? 'sm:col-span-2' : 'sm:col-span-3'}`}
            >
              <IsothermCard className="h-full rounded-sm border border-line bg-surface p-5">
                <div className="flex items-start justify-between">
                  <Icon className="size-8 text-accent" strokeWidth={1.3} aria-hidden />
                  <span aria-hidden className="font-mono text-xs font-medium text-muted">
                    {twoDigits(index + 1)}
                  </span>
                </div>
                <h3 className="mt-8 text-lg leading-snug font-bold lg:min-h-[3lh]">{title}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{note}</p>
              </IsothermCard>
            </motion.li>
          );
        })}
      </ul>
    </Section>
  );
}
