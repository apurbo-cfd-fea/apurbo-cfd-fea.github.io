import { portfolio } from '../data/portfolioData';
import { DuctTimeline, Manifold } from './motion/DuctTimeline';
import { Isotherm } from './motion/IsothermCard';
import { Reveal } from './motion/Reveal';
import { Highlights } from './Projects';
import { Section } from './Section';

/** One x position for the duct and its junctions: beside the text on phones, after the dates on desktop. */
const RAIL = 'left-[9px] lg:left-60';

export function Experience() {
  const roles = portfolio.experience.filter((entry) => entry.isVisible);
  if (roles.length === 0) return null;

  return (
    <Section id="experience" title="Experience" band>
      <DuctTimeline railClass={RAIL}>
        {roles.map(({ role, organization, dates, points }) => (
          <li key={`${role}-${organization}`} className="relative pb-12 last:pb-0">
            <Manifold className={`top-0.5 lg:top-1 ${RAIL}`} />
            <Reveal className="grid gap-y-1 pl-9 lg:grid-cols-[15rem_minmax(0,1fr)] lg:pl-0">
              <p
                className={`font-mono text-sm font-medium lg:pt-1 ${dates ? 'text-accent' : 'text-muted'}`}
              >
                {dates || 'Dates to be added'}
              </p>
              <div className="relative lg:pl-10">
                <Isotherm open />
                <h3 className="text-xl leading-snug font-bold lg:text-2xl">{role}</h3>
                <p className="mt-0.5 font-semibold text-muted">{organization}</p>
                <div className="max-w-[72ch] leading-relaxed text-muted">
                  <Highlights items={points} />
                </div>
              </div>
            </Reveal>
          </li>
        ))}
      </DuctTimeline>
    </Section>
  );
}
