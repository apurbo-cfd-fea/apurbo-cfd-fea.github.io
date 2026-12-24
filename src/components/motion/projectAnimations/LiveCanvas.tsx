import { useCallback, useEffect, useRef } from 'react';
import { useCursorEffects } from '../hooks';
import { useCanvasScene } from '../useCanvasScene';
import { createStage, type CreateVisual, type Pointer, type StageSettings } from './kit';

interface LiveCanvasProps {
  /** Must be stable: a module-level function or a memoised one. */
  create: CreateVisual;
  settings: StageSettings;
  /** Small monospace tag in the top left corner. */
  tag: string;
  /** Describes the picture for screen readers. */
  label: string;
  /** Sets the shape and the outer border. */
  className?: string;
}

/**
 * Framed live visual. The pointer is read from the surrounding card, because the card's own
 * button lies over the frame; without a card it is read from the frame itself.
 */
export function LiveCanvas({ create, settings, tag, label, className = '' }: LiveCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<Pointer>({ x: 0, y: 0, inside: false });
  const interactive = useCursorEffects();
  useCanvasScene(
    canvas,
    useCallback(() => createStage(pointer.current, create, settings), [create, settings]),
  );

  useEffect(() => {
    const element = canvas.current;
    const area = element?.closest('li') ?? element?.parentElement;
    const state = pointer.current;
    if (!element || !area || !interactive) return;
    const move = (event: Event) => {
      if (!(event instanceof PointerEvent) || event.pointerType === 'touch') return;
      const box = element.getBoundingClientRect();
      state.x = event.clientX - box.left;
      state.y = event.clientY - box.top;
      state.inside = true;
    };
    const leave = () => {
      state.inside = false;
    };
    area.addEventListener('pointermove', move, { passive: true });
    area.addEventListener('pointerleave', leave);
    return () => {
      area.removeEventListener('pointermove', move);
      area.removeEventListener('pointerleave', leave);
      leave();
    };
  }, [interactive]);

  const node = 'absolute size-1 rounded-full bg-flow/80';
  return (
    <div role="img" aria-label={label} className={`relative overflow-clip bg-sheet ${className}`}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      <span aria-hidden className="pointer-events-none absolute inset-3">
        <span className={`${node} top-0 left-0`} />
        <span className={`${node} top-0 right-0`} />
        <span className={`${node} bottom-0 left-0`} />
        <span className={`${node} right-0 bottom-0`} />
        <span className="live-tag absolute -top-1.5 left-2 rounded-xs px-1 py-0.5 font-mono text-[0.625rem] leading-3 font-medium tracking-wide">
          {tag}
        </span>
      </span>
    </div>
  );
}
