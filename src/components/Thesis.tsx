import { motion } from 'framer-motion';
import { Award, ExternalLink, UserRound, type LucideIcon } from 'lucide-react';
import { portfolio } from '../data/portfolioData';
import { linkProps } from '../lib/assets';
import { HybridCompositeCanvas } from './motion/HybridCompositeCanvas';
import { IsothermCard } from './motion/IsothermCard';
import { LiquidFill } from './motion/LiquidFill';
import { reveal } from './motion/Reveal';
import { Section } from './Section';

export function Thesis() {
  const { thesis } = portfolio;

  return (
    <Section id="thesis" title={thesis.sectionTitle} band>
      <div className="grid items-center gap-x-10 gap-y-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:gap-x-14">
        <motion.div {...reveal(0)}>
          <p className="inline-flex items-center gap-2.5 rounded-xs border border-accent/45 px-3 py-1.5 font-mono text-xs font-bold text-accent">
            <span aria-hidden className="breathing-dot size-2 rounded-full bg-heat" />
            {thesis.status}
          </p>
          <h3 className="mt-5 text-2xl leading-tight font-extrabold tracking-[-0.02em] text-balance sm:text-[2rem]">
            {thesis.topic}
          </h3>
          <p className="mt-4 max-w-[56ch] leading-relaxed text-muted">{thesis.summary}</p>

          <div className="mt-7">
            <IsothermCard className="rounded-sm border border-line-strong border-l-heat bg-bg p-5 in-data-[theme=light]:bg-surface sm:p-6">
              <p className="text-sm text-muted">Thesis Supervisor</p>
              <p className="mt-1 text-xl font-bold tracking-[-0.01em]">{thesis.supervisorName}</p>
              <p className="mt-3 inline-flex items-center gap-2 rounded-xs bg-wash px-2.5 py-1 text-sm font-bold text-accent">
                <Award className="size-4 flex-none" strokeWidth={2} aria-hidden />
                {thesis.supervisorDistinction}
              </p>
              <div className="relative z-10 mt-5 flex flex-wrap gap-2">
                <SupervisorLink icon={UserRound} text="Profile" url={thesis.supervisorProfileUrl} />
                <SupervisorLink icon={ExternalLink} text="Recognition" url={thesis.recognitionUrl} />
              </div>
            </IsothermCard>
          </div>
        </motion.div>

        <motion.div {...reveal(1, true)}>
          <HybridCompositeCanvas
            fiberA={thesis.fiberA}
            fiberB={thesis.fiberB}
            matrix={thesis.matrix}
          />
        </motion.div>
      </div>
    </Section>
  );
}

/** Muted until its URL is filled in. */
function SupervisorLink({ icon: Icon, text, url }: { icon: LucideIcon; text: string; url: string }) {
  const shape = 'inline-flex h-9 items-center gap-2 rounded-xs border px-3 font-mono text-xs';
  if (!url.trim())
    return (
      <span title={`${text} link not added yet`} className={`${shape} border-line text-quiet`}>
        <Icon className="size-3.5" aria-hidden />
        {text}
      </span>
    );
  return (
    <a {...linkProps(url)} data-yellow="" className={`liquid ${shape} border-accent font-semibold text-accent`}>
      <LiquidFill />
      <Icon className="size-3.5" aria-hidden />
      {text}
    </a>
  );
}
