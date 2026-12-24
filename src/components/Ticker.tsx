import { Pause, Play } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { MOTION } from './motion/config';
import { Marquee } from './motion/Marquee';

interface TickerProps {
  label: string;
  items: string[];
  /** Thin version used above the footer. */
  slim?: boolean;
}

export function Ticker({ label, items, slim = false }: TickerProps) {
  const [hovered, setHovered] = useState(false);
  const [held, setHeld] = useState(false);
  const Icon = held ? Play : Pause;

  return (
    <section
      aria-label={`Focus areas: ${label.replace(/\W+$/, '')}`}
      data-yellow={slim ? undefined : ''}
      className={`relative flex items-stretch overflow-clip font-mono uppercase ${
        slim
          ? 'h-10 border-y border-[#27272a] bg-[#121212] text-xs text-[#a1a1aa] in-data-[theme=light]:border-line in-data-[theme=light]:bg-surface in-data-[theme=light]:text-ink'
          : 'h-15 bg-yellow text-[0.9375rem] font-extrabold text-[#0a0a0a] in-data-[theme=light]:border-y in-data-[theme=light]:border-line sm:h-16 sm:text-base'
      }`}
      style={{ '--separator': slim ? 'var(--heat)' : '#0a0a0a' } as CSSProperties}
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <button
        type="button"
        onClick={() => setHeld((value) => !value)}
        aria-label={held ? 'Resume ticker' : 'Pause ticker'}
        className={`flex flex-none items-center gap-2.5 font-bold whitespace-nowrap text-yellow -outline-offset-4 ${
          slim
            ? 'border-r border-[#27272a] px-4 in-data-[theme=light]:border-line in-data-[theme=light]:bg-yellow in-data-[theme=light]:text-ink lg:pl-10'
            : 'bg-[#0a0a0a] px-4 text-[0.8125rem] sm:px-6 lg:pl-10'
        }`}
      >
        {label}
        <Icon className="size-3 fill-current motion-reduce:hidden" strokeWidth={2} aria-hidden />
      </button>
      <Marquee speed={slim ? MOTION.ticker.footerSpeed : MOTION.ticker.speed} paused={hovered || held}>
        {items.map((item) => (
          <span className="ticker-item" key={item}>
            {item}
          </span>
        ))}
      </Marquee>
    </section>
  );
}
