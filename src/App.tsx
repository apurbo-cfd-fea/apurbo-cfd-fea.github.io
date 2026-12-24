import { MotionConfig } from 'framer-motion';
import { Contact } from './components/Contact';
import { Credentials } from './components/Credentials';
import { Experience } from './components/Experience';
import { Hero } from './components/Hero';
import { FluidCursor } from './components/motion/FluidCursor';
import { MicrochannelScrollRail, railGutter } from './components/motion/MicrochannelScrollRail';
import { VortexWakeBand } from './components/motion/VortexWakeBand';
import { Navbar } from './components/Navbar';
import { Planned } from './components/Planned';
import { Projects } from './components/Projects';
import { Research } from './components/Research';
import { Skills } from './components/Skills';
import { Thesis } from './components/Thesis';
import { Ticker } from './components/Ticker';
import { portfolio } from './data/portfolioData';

export default function App() {
  const { ticker } = portfolio;

  return (
    <MotionConfig reducedMotion="user">
      <div id="top" className={railGutter}>
        <a
          href="#main"
          className="sr-only z-50 bg-fill px-4 py-2 font-semibold text-on-fill focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <Navbar />
        <main id="main">
          <Hero />
          <Ticker label={ticker.heroLabel} items={ticker.items} />
          <Research />
          <Thesis />
          <VortexWakeBand />
          <Projects />
          <Planned />
          <VortexWakeBand body="airfoil" />
          <Experience />
          <Credentials />
          <Skills />
          <Contact />
        </main>
        {ticker.showFooterTicker && <Ticker label={ticker.footerLabel} items={ticker.items} slim />}
        <footer className="bg-[#0a0a0a] text-[#a1a1aa]">
          <div className="shell flex flex-wrap items-center justify-between gap-4 py-7 text-sm">
            <p>
              © {new Date().getFullYear()} {portfolio.profile.name}
            </p>
            <a href="#top" className="py-2 font-semibold text-[#f4f4f5] transition-colors hover:text-yellow">
              Back to top
            </a>
          </div>
        </footer>
        <MicrochannelScrollRail />
        <FluidCursor />
      </div>
    </MotionConfig>
  );
}
