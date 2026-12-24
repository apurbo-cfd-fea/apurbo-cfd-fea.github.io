import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { twoDigits } from '../lib/sections';
import type { Project } from '../types';
import { AttachmentBar } from './AttachmentBar';
import { raiseCursor } from './motion/hooks';
import { LiquidFill } from './motion/LiquidFill';
import { ProjectLiveVisual } from './motion/projectAnimations/ProjectLiveVisual';
import { Highlights, Tools } from './Projects';

export interface OpenedProject {
  project: Project;
  number: number;
  /** Where the clicked card was on screen. */
  from: DOMRect;
}

interface ProjectDialogProps {
  opened: OpenedProject | null;
  onClose: () => void;
}

export function ProjectDialog({ opened, onClose }: ProjectDialogProps) {
  return (
    <AnimatePresence>
      {opened && <Detail key={opened.project.id} {...opened} onClose={onClose} />}
    </AnimatePresence>
  );
}

const MAX_WIDTH = 960;
const MARGIN = 16;

/**
 * Built on the native <dialog>, so focus trapping, the inert page behind it and focus
 * return come from the browser. The panel grows out of the card that was clicked.
 */
function Detail({ project, number, from, onClose }: OpenedProject & { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    raiseCursor();
    return () => element?.close();
  }, []);

  const [origin] = useState(() => ({
    opacity: 0,
    x: from.left + from.width / 2 - document.documentElement.clientWidth / 2,
    y: from.top + from.height / 2 - window.innerHeight / 2,
    scale: from.width / Math.min(MAX_WIDTH, document.documentElement.clientWidth - 2 * MARGIN),
  }));

  return (
    <dialog
      ref={dialog}
      aria-labelledby="project-dialog-title"
      className="detail"
      // Escape: play the exit animation instead of closing at once.
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <motion.div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 bg-[#0a0a0a]/75 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      />
      <div className="pointer-events-none flex h-full items-center justify-center p-4">
        <motion.div
          className="pointer-events-auto relative w-full border border-line-strong bg-surface"
          style={{ maxWidth: MAX_WIDTH }}
          initial={origin}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.97, transition: { duration: 0.16 } }}
          transition={{
            type: 'spring',
            stiffness: 340,
            damping: 34,
            opacity: { duration: 0.14 },
          }}
        >
          <div className="max-h-[calc(100dvh-2.125rem)] overflow-y-auto overscroll-contain">
            <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-line bg-surface px-5 py-3 sm:px-8">
              <p className="min-w-0 truncate font-mono text-xs font-medium text-muted">
                <span className="font-bold text-accent">{twoDigits(number)} //</span>{' '}
                {project.discipline}
              </p>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close project details"
                className="liquid inline-flex size-10 flex-none items-center justify-center rounded-xs border border-line text-muted"
              >
                <LiquidFill />
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <ProjectLiveVisual id={project.animationId} className="border-b border-line" />
            <div className="px-5 py-7 sm:px-8 sm:py-8">
              <h2
                id="project-dialog-title"
                className="text-2xl leading-tight font-extrabold tracking-[-0.02em] sm:text-[2rem]"
              >
                {project.title}
              </h2>
              <div className="mt-4 max-w-[68ch] leading-relaxed text-muted">
                <p>{project.summary}</p>
                <Highlights items={project.highlights} />
              </div>
              {project.results.length > 0 && (
                <div className="mt-6 max-w-[68ch] leading-relaxed text-muted">
                  <h3 className="font-bold text-ink">Results</h3>
                  <Highlights items={project.results} />
                </div>
              )}
              <Tools items={project.tools} className="mt-6" />
              <h3 className="mt-8 mb-3 font-bold">Project files</h3>
              <AttachmentBar attachments={project.attachments} owner={project.title} detailed />
            </div>
          </div>
        </motion.div>
      </div>
    </dialog>
  );
}
