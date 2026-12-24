import { motion } from 'framer-motion';
import { portfolio } from '../data/portfolioData';
import { Isotherm } from './motion/IsothermCard';
import { reveal } from './motion/Reveal';
import { Section } from './Section';

export function Skills() {
  return (
    <Section id="skills" title="Technical skills" band>
      <dl className="border-t border-line">
        {portfolio.skills.map(({ group, items }) => (
          <motion.div
            key={group}
            {...reveal()}
            className="relative grid gap-x-8 gap-y-3 border-b border-line py-5 md:grid-cols-[13rem_minmax(0,1fr)]"
          >
            <dt className="font-bold md:pt-1">{group}</dt>
            <dd>
              <Isotherm outer />
              <ul className="relative flex flex-wrap gap-2">
                {items.map((item) => (
                  <li
                    key={item}
                    className="rounded-xs border border-line bg-raised px-2.5 py-1 font-mono text-[0.8125rem]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </dd>
          </motion.div>
        ))}
      </dl>
    </Section>
  );
}
