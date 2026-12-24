import { motion } from 'framer-motion';
import { portfolio } from '../data/portfolioData';
import { AttachmentBar } from './AttachmentBar';
import { IsothermCard } from './motion/IsothermCard';
import { ProjectLiveVisual } from './motion/projectAnimations/ProjectLiveVisual';
import { reveal, Reveal } from './motion/Reveal';
import { Section } from './Section';

export function Planned() {
  const { plannedProjects, goal } = portfolio;

  return (
    <Section
      id="planned"
      title="Future goals and planned research"
      grid
      aside={
        <span className="rounded-xs border border-dashed border-accent bg-bg px-3 py-1.5 font-mono text-xs font-bold text-accent">
          PLANNED / UPCOMING
        </span>
      }
    >
      <ul className="grid gap-4 lg:grid-cols-3">
        {plannedProjects.map((item, index) => (
          <motion.li key={item.id} {...reveal(index, true)}>
            <IsothermCard className="flex h-full flex-col rounded-sm border border-dashed border-line-strong bg-bg p-4 md:grid md:grid-cols-2 md:gap-x-5 lg:flex">
              <ProjectLiveVisual
                id={item.animationId}
                className="rounded-xs border border-dashed border-line-strong md:row-span-2 md:self-start lg:self-stretch"
              />
              <div className="px-1 pt-5 pb-5 md:pt-0 lg:pt-5">
                <h3 className="text-lg leading-snug font-bold">{item.title}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
                  {item.description}
                </p>
              </div>
              <div className="mt-auto">
                <AttachmentBar attachments={item.attachments} owner={item.title} />
              </div>
            </IsothermCard>
          </motion.li>
        ))}
      </ul>

      <Reveal className="mt-4">
        <div
          data-yellow=""
          className="relative grid gap-x-12 gap-y-3 bg-yellow px-7 py-8 text-[#0a0a0a] sm:px-10 md:grid-cols-[auto_minmax(0,1fr)] md:items-center"
        >
          <h3 className="font-mono text-sm font-bold">{goal.title}</h3>
          <p className="text-xl leading-snug font-bold tracking-[-0.01em] sm:text-2xl">{goal.text}</p>
        </div>
      </Reveal>
    </Section>
  );
}
