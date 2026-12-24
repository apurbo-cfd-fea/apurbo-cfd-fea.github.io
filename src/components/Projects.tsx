import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { portfolio } from '../data/portfolioData';
import { twoDigits } from '../lib/sections';
import type { Project, ProjectCategory } from '../types';
import { AttachmentBar } from './AttachmentBar';
import { IsothermCard } from './motion/IsothermCard';
import { LiquidFill } from './motion/LiquidFill';
import { ProjectLiveVisual } from './motion/projectAnimations/ProjectLiveVisual';
import { reveal } from './motion/Reveal';
import { ProjectDialog, type OpenedProject } from './ProjectDialog';
import { Section } from './Section';

type Filter = 'All' | ProjectCategory;

const FILTERS: Filter[] = ['All', 'CFD', 'FEA', 'CAD & Machine Design', 'Mechatronics'];

const inFilter = (project: Project, filter: Filter) =>
  filter === 'All' || project.category === filter;

export function Projects() {
  const { projects } = portfolio;
  const [filter, setFilter] = useState<Filter>('All');
  const [opened, setOpened] = useState<OpenedProject | null>(null);

  return (
    <Section
      id="projects"
      title="Completed engineering projects"
      band
      aside={
        <div role="group" aria-label="Filter projects" className="flex flex-wrap gap-2">
          {FILTERS.map((name) => {
            const isActive = name === filter;
            return (
              <button
                key={name}
                type="button"
                aria-pressed={isActive}
                data-yellow={isActive ? '' : undefined}
                onClick={() => setFilter(name)}
                className={`liquid h-10 rounded-xs border px-3.5 text-sm font-bold ${
                  isActive
                    ? 'border-transparent text-on-fill'
                    : 'border-line-strong text-muted'
                }`}
              >
                {!isActive && <LiquidFill tone="thin" />}
                {isActive && (
                  <motion.span
                    layoutId="filter-pill"
                    className="absolute -inset-px rounded-xs bg-fill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  />
                )}
                <span className="relative">
                  {name}{' '}
                  <span className="font-mono text-xs">
                    {projects.filter((project) => inFilter(project, name)).length}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      }
    >
      <ul className="relative grid gap-5 md:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {projects.map(
            (project, index) =>
              inFilter(project, filter) && (
                <motion.li
                  key={project.id}
                  layout="position"
                  {...reveal(index % 2, true)}
                  exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.14 } }}
                  data-fluid="card"
                  className="card-rows"
                >
                  <ProjectCard
                    project={project}
                    number={index + 1}
                    onOpen={(card) => setOpened({ project, number: index + 1, from: card })}
                  />
                </motion.li>
              ),
          )}
        </AnimatePresence>
      </ul>
      <ProjectDialog opened={opened} onClose={() => setOpened(null)} />
    </Section>
  );
}

interface ProjectCardProps {
  project: Project;
  number: number;
  /** Receives the card's position on screen, so the detail view can grow out of it. */
  onOpen: (card: DOMRect) => void;
}

function ProjectCard({ project, number, onOpen }: ProjectCardProps) {
  return (
    <IsothermCard className="card-rows group rounded-sm border border-line bg-bg transition-colors hover:border-line-hover in-data-[theme=light]:bg-surface">
      <ProjectLiveVisual id={project.animationId} className="border-b border-line" />
      <div className="px-5 pt-5 sm:px-6">
        <p className="font-mono text-xs font-medium text-muted">
          <span className="font-bold text-accent">{twoDigits(number)} //</span> {project.discipline}
        </p>
        <h3 className="mt-2 text-lg leading-snug font-bold sm:text-xl">
          {/* The ::after layer makes the whole card open the detail view. */}
          <button
            type="button"
            onClick={(event) => {
              const card = event.currentTarget.closest('li');
              if (card) onOpen(card.getBoundingClientRect());
            }}
            data-fluid="card"
            aria-haspopup="dialog"
            className="text-left transition-colors group-hover:text-accent after:absolute after:inset-0"
          >
            {project.title}
          </button>
        </h3>
      </div>
      <div className="px-5 pt-3 text-[0.9375rem] leading-relaxed text-muted sm:px-6">
        <p>{project.summary}</p>
        <Highlights items={project.highlights} />
      </div>
      <Tools items={project.tools} className="self-end px-5 pt-5 sm:px-6" />
      <div className="self-end px-5 pt-4 pb-5 sm:px-6 sm:pb-6">
        <AttachmentBar attachments={project.attachments} owner={project.title} />
      </div>
    </IsothermCard>
  );
}

export function Highlights({ items }: { items: string[] }) {
  return (
    <ul className="mt-3 space-y-1.5">
      {items.map((item) => (
        <li
          key={item}
          className="relative pl-5 before:absolute before:top-[0.6em] before:left-0 before:size-1.5 before:bg-accent"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

export function Tools({ items, className = '' }: { items: string[]; className?: string }) {
  return (
    <ul aria-label="Tools and methods" className={`flex flex-wrap gap-1.5 ${className}`}>
      {items.map((tool) => (
        <li
          key={tool}
          className="rounded-xs bg-raised px-2 py-1 font-mono text-xs text-muted in-data-[theme=light]:bg-band"
        >
          {tool}
        </li>
      ))}
    </ul>
  );
}
