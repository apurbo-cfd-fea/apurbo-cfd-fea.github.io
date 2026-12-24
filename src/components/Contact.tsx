import { ArrowUpRight, Check, Copy, MapPin } from 'lucide-react';
import { portfolio } from '../data/portfolioData';
import { linkProps } from '../lib/assets';
import { useCopy } from '../lib/useCopy';
import { Isotherm } from './motion/IsothermCard';
import { LiquidFill } from './motion/LiquidFill';
import { Magnetic } from './motion/Magnetic';
import { Reveal } from './motion/Reveal';
import { Section } from './Section';

function CopyEmail({ email }: { email: string }) {
  const { state, copy } = useCopy(email);
  const label = { idle: 'Copy email', copied: 'Copied', failed: 'Select and copy manually' }[state];
  const Icon = state === 'copied' ? Check : Copy;

  return (
    <Magnetic>
      <button
        type="button"
        onClick={copy}
        data-yellow=""
        className="liquid inline-flex h-12 items-center gap-2 rounded-xs bg-fill px-5 font-bold text-on-fill"
      >
        <LiquidFill tone="bright" />
        <Icon className="size-4" aria-hidden />
        <span aria-live="polite">{label}</span>
      </button>
    </Magnetic>
  );
}

export function Contact() {
  const { contact, profile } = portfolio;
  const links = [
    { label: 'LinkedIn', url: contact.linkedin },
    { label: 'ResearchGate', url: contact.researchGate },
    { label: 'GitHub', url: contact.github },
  ];

  return (
    <Section id="contact" title="Contact" grid>
      <Reveal className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div>
          <a
            href={`mailto:${contact.email}`}
            className="text-[clamp(1.25rem,4.6vw,2.75rem)] leading-tight font-extrabold tracking-[-0.02em] break-words underline decoration-heat decoration-3 underline-offset-8 transition-colors hover:text-accent"
          >
            {contact.email}
          </a>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
            <CopyEmail email={contact.email} />
            <p className="flex items-center gap-2 text-muted">
              <MapPin className="size-4.5 text-accent" aria-hidden />
              {profile.location}
            </p>
          </div>
        </div>
        <ul className="border-t border-line">
          {links.map(({ label, url }) => (
            <li key={label} className="relative border-b border-line">
              <Isotherm />
              {url.trim() ? (
                <a
                  {...linkProps(url)}
                  className="group flex items-center justify-between py-4 font-bold transition-colors hover:text-accent"
                >
                  {label}
                  <ArrowUpRight
                    className="size-5 text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden
                  />
                </a>
              ) : (
                <p className="flex items-center justify-between py-4 font-bold text-muted">
                  {label}
                  <span className="text-sm font-normal">To be added</span>
                </p>
              )}
            </li>
          ))}
        </ul>
      </Reveal>
    </Section>
  );
}
