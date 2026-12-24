import { Download } from 'lucide-react';
import { useId } from 'react';
import { portfolio } from '../data/portfolioData';
import { linkProps } from '../lib/assets';
import { LiquidFill } from './motion/LiquidFill';
import { Magnetic } from './motion/Magnetic';

/** Becomes a live link as soon as profile.cvUrl is set in portfolioData.ts. */
export function CvButton({ compact = false }: { compact?: boolean }) {
  const { cvUrl } = portfolio.profile;
  const tipId = useId();
  const size = compact ? 'h-10 px-3.5 text-sm' : 'h-13 px-6';
  const shape = `inline-flex items-center justify-center gap-2 rounded-xs border font-bold whitespace-nowrap ${size}`;
  const content = (
    <>
      <Download className="size-4" aria-hidden />
      Download CV{compact ? '' : ' (PDF)'}
    </>
  );

  if (cvUrl.trim()) {
    return (
      <Magnetic>
        <a
          {...linkProps(cvUrl)}
          data-yellow=""
          className={`liquid ${shape} border-accent text-ink`}
        >
          <LiquidFill />
          {content}
        </a>
      </Magnetic>
    );
  }

  return (
    <Magnetic>
      <span className="group relative inline-flex">
        <button
          type="button"
          aria-disabled="true"
          aria-describedby={tipId}
          className={`${shape} cursor-not-allowed! border-dashed border-line-strong bg-bg text-muted`}
        >
          {content}
        </button>
        <span
          id={tipId}
          role="tooltip"
          className={`pointer-events-none absolute top-full z-20 mt-2 rounded-xs bg-ink px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-bg opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 ${
            compact ? 'right-0' : 'left-0'
          }`}
        >
          CV will be available soon
        </span>
      </span>
    </Magnetic>
  );
}
