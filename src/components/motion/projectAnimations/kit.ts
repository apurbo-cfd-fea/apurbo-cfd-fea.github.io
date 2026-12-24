/**
 * Shared drawing kit for the live visuals. Every visual is drawn on a 640-unit-wide sheet
 * and scaled to its frame, so a card and the detail view show exactly the same picture.
 */
import { canvasTheme, onRamp, type SolidName, type ToneName } from '../canvasTheme';
import { ease, type Scene } from '../useCanvasScene';

export const WIDTH = 640;
export const HEIGHT = 360;

/* Colours come from the live palette in canvasTheme.ts. Ask for them while drawing and never
   store them: that is what lets a visual change theme between two frames. */

/** Line, lettering or tint colour. */
export const ink = (tone: ToneName, alpha = 1) => `rgba(${canvasTheme.current.tones[tone]}, ${alpha})`;

/** Colour of a solid part. */
export const solid = (name: SolidName) => canvasTheme.current.solids[name];

/** Mesh lines drawn over coloured elements. */
export const mesh = (alpha: number) => ink('cut', alpha * canvasTheme.current.meshOpacity);

/** Fill for a stress, speed or temperature from 0 to 1, and the same for thin lines. */
export const warm = (value: number) => onRamp(canvasTheme.current.ramp, value);
export const warmLine = (value: number) => onRamp(canvasTheme.current.lineRamp, value);

/** Outlines the current path where a yellow shape would fade into a pale background. */
export function trim(c: CanvasRenderingContext2D, line: (width: number) => void) {
  const { outline } = canvasTheme.current;
  if (!outline) return;
  line(1);
  c.strokeStyle = outline;
  c.stroke();
}

export const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
export const mix = (from: number, to: number, share: number) => from + (to - from) * share;

/** Repeatable random numbers, so a still frame always looks the same. */
export function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

export interface LabelOptions {
  tone?: ToneName;
  alpha?: number;
  align?: CanvasTextAlign;
  size?: number;
}

export interface VisualFrame {
  c: CanvasRenderingContext2D;
  /** Sheet height in units: 360 in a 16:9 frame. */
  height: number;
  /** Seconds of animation so far. */
  t: number;
  dt: number;
  /** Hover strength, easing from 0 to 1. */
  on: number;
  /** Pointer on the sheet, smoothed and kept inside it. */
  x: number;
  y: number;
  /** Reduced motion: draw one clear, settled picture. */
  still: boolean;
  /** Sets a line width that stays readable at every frame size. */
  line: (width: number) => void;
  label: (text: string, x: number, y: number, options?: LabelOptions) => void;
}

/** Draws one frame. */
export type Visual = (frame: VisualFrame) => void;
export type CreateVisual = () => Visual;

export interface Pointer {
  x: number;
  y: number;
  inside: boolean;
}

export interface StageSettings {
  enabled: boolean;
  speed: number;
  /** Strength of the pointer's effect. */
  reaction: number;
}

/** Wraps a visual with the sheet, the clock and the smoothed pointer. */
export function createStage(pointer: Pointer, create: CreateVisual, settings: StageSettings): Scene {
  const visual = create();
  let t = 0;
  let on = 0;
  let x = WIDTH / 2;
  let y = HEIGHT / 2;

  return ({ paint: c, width, height: pixels, dt, still: reduced }) => {
    const scale = width / WIDTH;
    const height = pixels / scale;
    const still = reduced || !settings.enabled;
    const hovered = pointer.inside && !still;
    if (hovered) {
      const [px, py] = [clamp(pointer.x / scale, 0, WIDTH), clamp(pointer.y / scale, 0, height)];
      const follow = on < 0.02 ? 1e6 : 9;
      x = ease(x, px, dt, follow);
      y = ease(y, py, dt, follow);
    }
    on = ease(on, hovered ? 1 : 0, dt, 5);
    const step = still ? 0 : dt * settings.speed;
    t += step;

    c.save();
    c.scale(scale, scale);
    c.fillStyle = canvasTheme.current.bg;
    c.fillRect(0, 0, WIDTH, height);
    c.beginPath();
    for (let gx = 40; gx < WIDTH; gx += 40) {
      c.moveTo(gx, 0);
      c.lineTo(gx, height);
    }
    for (let gy = 20; gy < height; gy += 40) {
      c.moveTo(0, gy);
      c.lineTo(WIDTH, gy);
    }
    c.lineWidth = 1;
    c.strokeStyle = canvasTheme.current.grid;
    c.stroke();
    c.lineCap = 'round';
    c.lineJoin = 'round';

    const thin = Math.max(0.8, 0.9 / scale);
    visual({
      c,
      height,
      t,
      dt: step,
      on: on * settings.reaction,
      x,
      y,
      still,
      line: (lineWidth) => {
        c.lineWidth = lineWidth * thin;
      },
      label: (text, lx, ly, { tone = 'soft', alpha = 1, align = 'left', size = 11 } = {}) => {
        c.font = `500 ${Math.max(size, 9 / scale)}px "JetBrains Mono Variable", ui-monospace, monospace`;
        c.textAlign = align;
        c.textBaseline = 'middle';
        c.fillStyle = ink(tone, alpha);
        c.fillText(text, lx, ly);
      },
    });
    c.restore();
    return !still;
  };
}

export type Point = readonly [number, number];

export function trace(c: CanvasRenderingContext2D | Path2D, points: readonly Point[], close = false) {
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
}

/** Straight arrow with a small solid head. Uses the current line width. */
export function arrow(
  c: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colour: string,
  head = 7,
) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  if (length < 1) return;
  const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length];
  const size = Math.min(head, length);
  const [bx, by] = [x1 - ux * size, y1 - uy * size];
  c.strokeStyle = c.fillStyle = colour;
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(bx, by);
  c.stroke();
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(bx - uy * size * 0.42, by + ux * size * 0.42);
  c.lineTo(bx + uy * size * 0.42, by - ux * size * 0.42);
  c.closePath();
  c.fill();
}

/** Soft amber light. */
export function glow(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  strength: number,
) {
  const { glowShare, glowLimit } = canvasTheme.current;
  const alpha = Math.min(glowLimit, strength * glowShare);
  if (alpha < 0.01) return;
  const light = c.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, ink('glow', alpha));
  light.addColorStop(0.4, ink('glow', alpha * 0.36));
  light.addColorStop(1, ink('glow', 0));
  c.fillStyle = light;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** Fixed-support hatching along a line. (nx, ny) points into the support. */
export function hatch(
  c: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  nx: number,
  ny: number,
  spacing = 12,
) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const count = Math.round(length / spacing);
  const [ux, uy] = [(x1 - x0) / count, (y1 - y0) / count];
  c.beginPath();
  for (let i = 0; i < count; i++) {
    const [x, y] = [x0 + ux * (i + 1), y0 + uy * (i + 1)];
    c.moveTo(x, y);
    c.lineTo(x - ux * 0.8 + nx, y - uy * 0.8 + ny);
  }
  c.moveTo(x0, y0);
  c.lineTo(x1, y1);
  c.stroke();
}

/** Parallel projection. Larger x and y come toward the viewer, z points up. */
export function view(yaw: number, pitch: number, cx: number, cy: number, scale = 1) {
  const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
  const [flat, up] = [Math.sin(pitch), Math.cos(pitch)];
  return {
    at: (x: number, y: number, z: number): Point => [
      cx + (x * cos - y * sin) * scale,
      cy + ((x * sin + y * cos) * flat - z * up) * scale,
    ],
    /** Sheet position back to the z = 0 plane. */
    ground: (px: number, py: number): Point => {
      const [a, b] = [(px - cx) / scale, (py - cy) / scale / flat];
      return [a * cos + b * sin, b * cos - a * sin];
    },
    /** Direction toward the viewer. */
    toward: [sin * up, cos * up, flat] as const,
  };
}
