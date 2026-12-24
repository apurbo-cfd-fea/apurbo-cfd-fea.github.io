import { useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { useCanvasTheme, type SceneTone } from './canvasTheme';

export interface SceneFrame {
  paint: CanvasRenderingContext2D;
  width: number;
  height: number;
  /** Seconds since the last frame, at most 1/30. Zero when only redrawing. */
  dt: number;
  /** Reduced motion: draw a settled picture. */
  still: boolean;
  tone: SceneTone;
}

/** Draws one frame. Return true to be called again next frame, false to rest until woken. */
export type Scene = (frame: SceneFrame) => boolean;

/**
 * Runs a scene on a canvas: sharp on any screen density, paused off screen, redrawn on
 * resize and theme change, a single still frame with reduced motion. React never re-renders.
 * `createScene` must be stable (module level or useCallback). Returns `wake`, which
 * restarts a scene that has come to rest.
 */
export function useCanvasScene(
  canvas: RefObject<HTMLCanvasElement | null>,
  createScene: () => Scene,
): () => void {
  const reduced = useReducedMotion() ?? false;
  const start = useRef<() => void>(() => {});
  const redraw = useRef<() => void>(() => {});
  const theme = useCanvasTheme(useCallback(() => redraw.current(), []));

  useEffect(() => {
    const element = canvas.current;
    const paint = element?.getContext('2d');
    if (!element || !paint) return;

    const scene = createScene();
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let onScreen = false;

    const draw = (dt: number) => {
      if (!width || !height) return false;
      const ratio = element.width / width;
      paint.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint.clearRect(0, 0, width, height);
      return scene({ paint, width, height, dt, still: reduced, tone: theme.current.scene });
    };
    const tick = (now: number) => {
      const again = draw(Math.min((now - last) / 1000, 1 / 30));
      last = now;
      frame = again && onScreen ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame || !onScreen) return;
      if (reduced) {
        draw(0);
        return;
      }
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    start.current = wake;
    // Off screen too, so nothing scrolls into view in the old colours.
    redraw.current = () => draw(0);

    const sizes = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width;
      height = entry.contentRect.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      draw(0);
      wake();
    });
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) wake();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    sizes.observe(element);
    visibility.observe(element);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      visibility.disconnect();
      start.current = redraw.current = () => {};
    };
  }, [canvas, createScene, reduced, theme]);

  return useCallback(() => start.current(), []);
}

/** Moves `from` toward `to` at a rate that does not depend on the frame rate. */
export const ease = (from: number, to: number, dt: number, rate: number) =>
  from + (to - from) * (1 - Math.exp(-dt * rate));

export const smoothstep = (low: number, high: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
};
