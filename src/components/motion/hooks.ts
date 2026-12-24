import { useReducedMotion, useScroll } from 'framer-motion';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { SECTIONS, type SectionId } from '../../lib/sections';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';

function subscribe(onChange: () => void) {
  const query = window.matchMedia(FINE_POINTER);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** True with a mouse or trackpad and no reduced-motion preference. */
export function useCursorEffects(): boolean {
  const finePointer = useSyncExternalStore(subscribe, () => window.matchMedia(FINE_POINTER).matches);
  const reduced = useReducedMotion();
  return finePointer && !reduced;
}

/** The section at the middle of the screen. Re-renders only when that section changes. */
export function useActiveSection(): SectionId {
  const { scrollYProgress } = useScroll();
  const [current, setCurrent] = useState<SectionId>(SECTIONS[0].id);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(entry.target.id as SectionId);
        }
      },
      { rootMargin: '-45% 0px -54% 0px' },
    );
    for (const { id } of SECTIONS) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  // The last section can be too short to ever reach the middle of a tall screen.
  useEffect(() => scrollYProgress.on('change', (progress) => setAtEnd(progress > 0.995)), [
    scrollYProgress,
  ]);

  return atEnd ? SECTIONS[SECTIONS.length - 1].id : current;
}

const RAISE_CURSOR = 'cursor:raise';

/** Call after opening a modal dialog, so the cursor effect is drawn above it. */
export const raiseCursor = () => window.dispatchEvent(new Event(RAISE_CURSOR));

export function onRaiseCursor(listener: () => void) {
  window.addEventListener(RAISE_CURSOR, listener);
  return () => window.removeEventListener(RAISE_CURSOR, listener);
}
