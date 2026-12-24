import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { portfolio } from '../data/portfolioData';
import { SECTIONS } from '../lib/sections';
import { CvButton } from './CvButton';
import { useActiveSection } from './motion/hooks';
import { LiquidFill } from './motion/LiquidFill';

const LINKS = SECTIONS.filter((section) => section.nav);

type Theme = 'dark' | 'light';

function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  );

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    root.dataset.themeSwitching = '';
    root.dataset.theme = next;
    void root.offsetHeight; // apply the new colours before transitions come back
    delete root.dataset.themeSwitching;
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Storage is blocked: the choice still applies until the page is closed.
    }
    setTheme(next);
  };

  return { theme, toggle };
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const active = useActiveSection();
  const iconButton =
    'liquid inline-flex size-10 items-center justify-center rounded-xs border border-line text-muted';

  return (
    <header
      className="sticky top-0 z-40 border-b border-line bg-bg"
      onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
    >
      <div className="shell flex h-16 items-center justify-between gap-3">
        <a href="#top" className="font-extrabold tracking-tight whitespace-nowrap">
          {portfolio.profile.name}
        </a>

        <nav aria-label="Sections" className="hidden h-full xl:flex">
          {LINKS.map(({ id, nav }) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={active === id ? 'true' : undefined}
              className={`relative flex h-full items-center px-3.5 text-sm font-semibold transition-colors hover:text-ink ${
                active === id ? 'text-ink' : 'text-muted'
              }`}
            >
              {nav}
              {active === id && (
                <motion.span
                  layoutId="nav-marker"
                  className="absolute inset-x-3.5 -bottom-px h-[3px] bg-heat"
                  transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                />
              )}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className={iconButton}
          >
            <LiquidFill />
            {theme === 'dark' ? (
              <Sun className="size-4.5" aria-hidden />
            ) : (
              <Moon className="size-4.5" aria-hidden />
            )}
          </button>
          <div className="hidden sm:block">
            <CvButton compact />
          </div>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className={`${iconButton} xl:hidden`}
          >
            <LiquidFill />
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            aria-label="Sections"
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-bg xl:hidden"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2, ease: [0.3, 0.8, 0.3, 1] }}
          >
            <div className="shell flex flex-col py-3">
              {LINKS.map(({ id, nav }) => (
                <a
                  key={id}
                  href={`#${id}`}
                  onClick={() => setOpen(false)}
                  aria-current={active === id ? 'true' : undefined}
                  className={`flex items-center justify-between border-b border-line py-3 font-bold last-of-type:border-b-0 hover:text-accent ${
                    active === id ? 'text-accent' : ''
                  }`}
                >
                  {nav}
                  {active === id && <span aria-hidden className="size-2 bg-heat" />}
                </a>
              ))}
              <div className="py-3 sm:hidden">
                <CvButton />
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
