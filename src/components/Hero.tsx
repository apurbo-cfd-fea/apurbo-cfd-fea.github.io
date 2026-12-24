import { motion, useScroll } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useRef } from 'react';
import { portfolio } from '../data/portfolioData';
import { CvButton } from './CvButton';
import { ProfilePhoto } from './MediaSlot';
import { MOTION } from './motion/config';
import { CountUp } from './motion/CountUp';
import { GridSpotlight } from './motion/GridSpotlight';
import { LiquidFill } from './motion/LiquidFill';
import { Magnetic } from './motion/Magnetic';
import { ParallaxLayer } from './motion/ParallaxLayer';
import { reveal } from './motion/Reveal';
import { Streamlines } from './Streamlines';

/** Zone references along the sheet edge, as on an engineering drawing. */
const ZONES = ['1', '2', '3', '4', '5', '6', '7', '8'];

export function Hero() {
  const { profile, metrics } = portfolio;
  const section = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end start'] });
  const { parallax } = MOTION;

  return (
    <section ref={section} id="hero" className="relative overflow-clip">
      <ParallaxLayer
        progress={scrollYProgress}
        distance={parallax.grid}
        className="absolute inset-x-0 top-0 bottom-0"
      >
        <GridSpotlight />
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 hidden justify-around border-b border-line font-mono text-[0.625rem] leading-5 text-quiet lg:flex"
        >
          {ZONES.map((zone) => (
            <span key={zone}>{zone}</span>
          ))}
        </div>
      </ParallaxLayer>

      <div className="shell grid items-center gap-x-16 gap-y-14 pt-12 pb-16 lg:grid-cols-[minmax(0,1fr)_20rem] lg:pt-13 xl:gap-x-20 xl:pr-16">
        <ParallaxLayer
          progress={scrollYProgress}
          distance={parallax.headline}
          className="relative z-10"
        >
          <motion.p {...reveal(0)} className="font-mono text-sm font-bold text-accent sm:text-base">
            {profile.role}
          </motion.p>
          <motion.h1
            {...reveal(1)}
            className="mt-4 text-[clamp(3rem,8vw,5.75rem)] leading-[0.94] font-extrabold tracking-[-0.045em]"
          >
            {profile.name}
          </motion.h1>
          <motion.p {...reveal(2)} className="mt-6 text-xl leading-snug font-bold sm:text-2xl">
            {profile.focus}
          </motion.p>
          <motion.p {...reveal(3)} className="mt-4 max-w-[62ch] leading-relaxed text-muted lg:max-w-[56ch]">
            {profile.summary}
          </motion.p>
          <motion.p {...reveal(4)} className="mt-4 text-sm font-medium text-muted">
            {profile.affiliation}
          </motion.p>
          <motion.div {...reveal(5)} className="mt-7 flex flex-wrap gap-3">
            <Magnetic>
              <a
                href="#projects"
                data-yellow=""
                className="liquid inline-flex h-13 items-center gap-2 rounded-xs bg-fill px-6 font-bold text-on-fill"
              >
                <LiquidFill tone="bright" />
                Explore Projects
                <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden />
              </a>
            </Magnetic>
            <Magnetic>
              <a
                href="#planned"
                className="liquid inline-flex h-13 items-center rounded-xs border border-line-strong bg-bg px-6 font-bold"
              >
                <LiquidFill />
                Future Research
              </a>
            </Magnetic>
            <CvButton />
            <a
              href="#thesis"
              className="group inline-flex h-13 items-center gap-2 px-2 font-bold text-muted transition-colors hover:text-accent"
            >
              <span className="border-b border-line-strong transition-colors group-hover:border-accent">Thesis</span>
            </a>
          </motion.div>
        </ParallaxLayer>

        <ParallaxLayer
          progress={scrollYProgress}
          distance={parallax.photo}
          className="relative mx-auto w-60 sm:w-72 lg:w-full"
        >
          <Streamlines />
          <motion.div
            className="relative"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: MOTION.reveal.ease, delay: 0.1 }}
          >
            <ProfilePhoto image={profile.profileImageUrl} name={profile.name} />
          </motion.div>
        </ParallaxLayer>
      </div>

      <div className="relative z-10 border-t border-line bg-bg">
        <dl className="shell grid grid-cols-2 lg:grid-cols-4">
          {metrics.map(({ value, label }, index) => (
            <div
              key={label}
              className={`flex flex-col-reverse justify-end py-5 ${index % 2 ? 'border-l border-line pl-5' : ''} ${
                index > 1 ? 'border-t border-line lg:border-t-0' : ''
              } ${index === 2 ? 'lg:border-l lg:pl-5' : ''}`}
            >
              <dt className="mt-1 text-sm text-muted">{label}</dt>
              <dd className="font-mono text-xl font-extrabold tracking-tight whitespace-nowrap text-accent sm:text-2xl lg:text-[2rem] lg:leading-tight">
                <CountUp value={value} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
