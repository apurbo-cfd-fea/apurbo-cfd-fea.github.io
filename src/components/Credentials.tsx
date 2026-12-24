import { motion } from 'framer-motion';
import { ArrowUpRight, Award, BadgeCheck, Check, Copy } from 'lucide-react';
import { portfolio } from '../data/portfolioData';
import { linkProps } from '../lib/assets';
import { useCopy } from '../lib/useCopy';
import { Isotherm, IsothermCard } from './motion/IsothermCard';
import { LiquidFill } from './motion/LiquidFill';
import { reveal, Reveal } from './motion/Reveal';
import { Section } from './Section';

/** Selectable ID with a copy button: the verification page asks for it. */
function CredentialId({ id, owner }: { id: string; owner: string }) {
  const { state, copy } = useCopy(id);
  const Icon = state === 'copied' ? Check : Copy;

  return (
    <div className="mb-4 text-sm">
      <p className="text-muted">Credential ID</p>
      <div className="relative z-10 mt-1 flex items-center gap-2">
        <code className="font-mono font-bold break-all select-all">{id}</code>
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy credential ID: ${owner}`}
          className="liquid inline-flex size-8 flex-none items-center justify-center rounded-xs border border-line-strong text-muted"
        >
          <LiquidFill />
          <Icon className="size-3.5" aria-hidden />
        </button>
        <span aria-live="polite" className="text-xs text-muted">
          {{ idle: '', copied: 'Copied', failed: 'Select and copy' }[state]}
        </span>
      </div>
    </div>
  );
}

export function Credentials() {
  const { education, award, certifications, languages } = portfolio;

  return (
    <Section id="credentials" title="Education and certifications">
      <ol className="border-t border-line">
        {education.map(({ period, degree, institution, results }) => (
          <motion.li
            key={degree}
            {...reveal()}
            className="relative grid gap-x-8 gap-y-1 border-b border-line py-5 md:grid-cols-[13rem_minmax(0,1fr)_auto] md:items-center"
          >
            <Isotherm />
            <p className="font-mono text-sm font-medium text-accent">{period}</p>
            <div>
              <h3 className="text-lg leading-snug font-bold">{degree}</h3>
              <p className="text-[0.9375rem] text-muted">{institution}</p>
            </div>
            <dl className="mt-2 flex gap-7 md:mt-0 md:text-right">
              {results.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="font-mono font-bold whitespace-nowrap">{value}</dd>
                </div>
              ))}
            </dl>
          </motion.li>
        ))}
      </ol>

      <Reveal className="mt-8">
        <p className="relative flex items-center gap-4 rounded-sm border border-line-hover bg-wash px-5 py-4 font-bold sm:px-6 sm:text-lg">
          <Award className="size-6 flex-none text-accent" strokeWidth={1.6} aria-hidden />
          {award}
          <Isotherm />
        </p>
      </Reveal>

      <h3 className="mt-14 text-xl font-bold">Professional certifications</h3>
      <ul className="mt-5 grid gap-4 md:grid-cols-3">
        {certifications.map(({ name, verifyUrl, credentialId }, index) => (
          <motion.li key={name} {...reveal(index)}>
            <IsothermCard className="flex h-full flex-col rounded-sm border border-line bg-surface p-5 md:min-h-40">
            <BadgeCheck className="size-7 text-accent" strokeWidth={1.5} aria-hidden />
            <p className="mt-4 mb-3 leading-snug font-bold">{name}</p>
            {credentialId?.trim() && <CredentialId id={credentialId.trim()} owner={name} />}
            {verifyUrl.trim() ? (
              <a
                {...linkProps(verifyUrl)}
                aria-label={`Verify credential: ${name}`}
                data-yellow=""
                className="liquid z-10 mt-auto inline-flex h-9 items-center gap-1.5 self-start rounded-xs border border-accent px-3 text-sm font-bold text-accent"
              >
                <LiquidFill />
                Verify
                <ArrowUpRight className="size-4" aria-hidden />
              </a>
            ) : (
              <p className="mt-auto text-sm text-muted">Verification link to be added</p>
            )}
            </IsothermCard>
          </motion.li>
        ))}
      </ul>

      <dl className="mt-8 flex flex-wrap items-baseline gap-x-8 gap-y-2">
        <dt className="font-bold">Languages</dt>
        {languages.map(({ name, level }) => (
          <dd key={name} className="text-muted">
            <span className="font-semibold text-ink">{name}</span> ({level})
          </dd>
        ))}
      </dl>
    </Section>
  );
}
