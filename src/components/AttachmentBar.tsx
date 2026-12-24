import { Activity, Box, ExternalLink, FileText, Presentation, type LucideIcon } from 'lucide-react';
import { linkProps } from '../lib/assets';
import type { Attachments } from '../types';
import { LiquidFill } from './motion/LiquidFill';

type SlotKey = Exclude<keyof Attachments, 'externalLabel'>;

/** Fixed order, so every card reserves the same five positions. */
const SLOTS: { key: SlotKey; short: string; full: string; icon: LucideIcon }[] = [
  { key: 'report', short: 'PDF', full: 'Report PDF', icon: FileText },
  { key: 'cad', short: 'CAD', full: 'CAD / STEP File', icon: Box },
  { key: 'simulation', short: 'Case', full: 'Simulation / Case File', icon: Activity },
  { key: 'presentation', short: 'Video', full: 'Presentation / Video', icon: Presentation },
  { key: 'external', short: 'Link', full: 'External Link', icon: ExternalLink },
];

interface AttachmentBarProps {
  attachments: Attachments;
  /** Names the project for screen readers. */
  owner: string;
  /** Detail view: full slot names with room for a status line. */
  detailed?: boolean;
}

export function AttachmentBar({ attachments, owner, detailed = false }: AttachmentBarProps) {
  return (
    <div className="@container">
      <ul
        aria-label={`Files for ${owner}`}
        className={
          detailed
            ? 'grid grid-cols-1 gap-2 @sm:grid-cols-2 @3xl:grid-cols-5'
            : 'grid grid-cols-6 gap-1.5 @lg:grid-cols-5'
        }
      >
        {SLOTS.map(({ key, short, full, icon: Icon }, index) => {
          const path = attachments[key].trim();
          const custom = key === 'external' ? attachments.externalLabel : undefined;

          const cell = detailed
            ? 'flex h-full min-h-13 items-center gap-3 px-3 py-2.5 text-[0.8125rem] leading-snug @3xl:flex-col @3xl:items-start @3xl:gap-2'
            : 'flex h-full min-h-13 flex-col items-center justify-center gap-1.5 px-1 py-1.5 text-center font-mono text-[0.6875rem] leading-tight';
          const span = detailed ? '' : index < 3 ? 'col-span-2 @lg:col-span-1' : 'col-span-3 @lg:col-span-1';

          const content = (
            <>
              <Icon className="size-4 flex-none" strokeWidth={1.6} aria-hidden />
              {detailed ? (
                <span>
                  <span className="block font-semibold">{custom || full}</span>
                  <span className="block font-mono text-xs">{path ? 'Open' : 'Pending'}</span>
                </span>
              ) : (
                <span>{path ? custom || short : `${short} Pending`}</span>
              )}
            </>
          );

          return (
            <li key={key} className={span}>
              {path ? (
                <a
                  {...linkProps(path)}
                  aria-label={`${custom || full}: ${owner}`}
                  data-yellow=""
                  className={`liquid ${cell} z-10 rounded-xs border border-accent font-semibold text-accent`}
                >
                  <LiquidFill />
                  {content}
                </a>
              ) : (
                <span
                  title={`${full} not added yet`}
                  className={`${cell} rounded-xs border border-[#27272a] text-quiet in-data-[theme=light]:border-[#8e8e96]`}
                >
                  {content}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
