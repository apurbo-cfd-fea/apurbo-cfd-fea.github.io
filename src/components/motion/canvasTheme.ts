/**
 * CANVAS COLOURS for both site themes. Everything drawn in code takes its colours from here.
 * The palette is live: one observer watches <html data-theme>, swaps `canvasTheme.current`
 * before the next paint, and has every canvas redraw. React never re-renders for it.
 *
 * The matching colours for CSS and inline SVG are the theme tokens at the top of index.css.
 */
import { useEffect } from 'react';

type Rgb = readonly [number, number, number];

/** Colours as "r, g, b", ready for rgba(). */
interface Tones {
  bg: string;
  /** Structure and lettering, from quiet to strong. */
  dim: string;
  mid: string;
  soft: string;
  pale: string;
  /** Active stress or flow as thin lines and lettering. */
  heat: string;
  /** The same as solid shapes. */
  fill: string;
  /** The same as soft light and tints. */
  glow: string;
  /** Lines that must stand out from anything warm. */
  core: string;
  /** Small, very hot marks. */
  spark: string;
  /** Mesh lines and slots cut into a solid. */
  cut: string;
  /** Ground under the cart. */
  soil: string;
}
export type ToneName = keyof Tones;

/** Solid parts, named after what they are used for. */
interface Solids {
  wall: string;
  plate: string;
  duct: string;
  section: string;
  deck: string;
  basket: string;
  housing: string;
  wheel: string;
  tyre: string;
  tread: string;
  road: string;
  chassis: string;
  arm: string;
  damper: string;
  joint: string;
  ply: string;
  plyFace: string;
  bore: string;
  flankLit: string;
  flankShade: string;
}
export type SolidName = keyof Solids;

/** Scroll channel and wake bands. */
export interface SceneTone {
  line: string;
  /** The same lines far from the body. */
  far: string;
  heat: string;
  core: string;
  graphite: string;
  /** Tracer and pressure waves inside the filled channel. */
  pulse: string;
  /** Multiplies the opacity of thin lines: pale backgrounds need more. */
  lineBoost: number;
}

export interface CanvasPalette {
  name: 'dark' | 'light';
  bg: string;
  grid: string;
  tones: Tones;
  solids: Solids;
  /** Fill colours for a stress, speed or temperature from 0 to 1, and the same for thin lines. */
  ramp: string[];
  lineRamp: string[];
  /** Turned steel from top to bottom, and a metal ball from its highlight outward. */
  steel: readonly [string, string, string, string];
  ball: readonly [string, string];
  meshOpacity: number;
  /** Soft light: share of the asked opacity, and the most it may reach. */
  glowShare: number;
  glowLimit: number;
  /** Thin line around solid yellow shapes. '' where they stand out without one. */
  outline: string;
  /** Hybrid weave: casing, edge, body and highlight of each fibre, then the resin. */
  fiberA: readonly [string, string, string, string];
  fiberB: readonly [string, string, string, string];
  resin: Rgb;
  resinCrest: Rgb;
  resinEdge: string;
  scene: SceneTone;
  cursor: { rim: Rgb; body: Rgb; rimBoost: number; bodyBoost: number };
}

const RAMP_STEPS = 48;

function ramp(...stops: Rgb[]): string[] {
  return Array.from({ length: RAMP_STEPS + 1 }, (_, i) => {
    const at = (i / RAMP_STEPS) * (stops.length - 1);
    const from = Math.min(stops.length - 2, Math.floor(at));
    const mixed = stops[from].map((value, k) => Math.round(value + (stops[from + 1][k] - value) * (at - from)));
    return `rgb(${mixed.join(',')})`;
  });
}

const DARK_RAMP = ramp([44, 44, 49], [92, 82, 54], [166, 132, 36], [245, 197, 24]);

const DARK: CanvasPalette = {
  name: 'dark',
  bg: '#0a0a0a',
  grid: 'rgba(255, 255, 255, 0.04)',
  tones: {
    bg: '10, 10, 10',
    dim: '63, 63, 70',
    mid: '113, 113, 122',
    soft: '161, 161, 170',
    pale: '212, 212, 216',
    heat: '245, 197, 24',
    fill: '245, 197, 24',
    glow: '245, 197, 24',
    core: '255, 236, 160',
    spark: '255, 236, 160',
    cut: '10, 10, 10',
    soil: '39, 39, 42',
  },
  solids: {
    wall: '#17171a',
    plate: '#151517',
    duct: '#1a1a1d',
    section: '#141416',
    deck: '#2a2a2f',
    basket: '#141416',
    housing: '#0a0a0a',
    wheel: '#111113',
    tyre: '#101012',
    tread: '#3a3a40',
    road: '#161618',
    chassis: '#1c1c20',
    arm: '#34343a',
    damper: '#232327',
    joint: '#0a0a0a',
    ply: '#0f0f11',
    plyFace: 'rgba(24, 24, 27, 0.94)',
    bore: '#0d0d0f',
    flankLit: '#2b2b30',
    flankShade: '#19191c',
  },
  ramp: DARK_RAMP,
  lineRamp: DARK_RAMP,
  steel: ['#26262a', '#8b8b94', '#55555d', '#1b1b1f'],
  ball: ['#6b6b74', '#232327'],
  meshOpacity: 1,
  glowShare: 1,
  glowLimit: 1,
  outline: '',
  fiberA: ['#0a0a0a', '#63636c', '#a1a1aa', '#e4e4e7'],
  fiberB: ['#0a0a0a', '#8a6d0c', '#f5c518', '#ffeaa0'],
  resin: [176, 124, 14],
  resinCrest: [236, 184, 14],
  resinEdge: '74, 55, 10',
  scene: {
    line: '245, 197, 24',
    far: '245, 197, 24',
    heat: '245, 197, 24',
    core: '255, 238, 170',
    graphite: '92, 92, 102',
    pulse: '255, 238, 170',
    lineBoost: 1,
  },
  cursor: { rim: [245, 197, 24], body: [245, 197, 24], rimBoost: 1, bodyBoost: 1 },
};

/** Ink on engineering paper. Yellow only fills shapes; ochre takes over lines and lettering. */
const LIGHT: CanvasPalette = {
  name: 'light',
  bg: '#f4f4f2',
  grid: 'rgba(10, 10, 10, 0.06)',
  tones: {
    bg: '244, 244, 242',
    dim: '161, 161, 170',
    mid: '113, 113, 122',
    soft: '82, 82, 91',
    pale: '24, 24, 27',
    heat: '180, 83, 9',
    fill: '245, 197, 24',
    glow: '217, 119, 6',
    core: '24, 24, 27',
    spark: '180, 83, 9',
    cut: '24, 24, 27',
    soil: '200, 200, 205',
  },
  solids: {
    wall: '#d4d4d8',
    plate: '#e4e4e7',
    duct: '#d4d4d8',
    section: '#ffffff',
    deck: '#d4d4d8',
    basket: '#ffffff',
    housing: '#ffffff',
    wheel: '#ffffff',
    tyre: '#e4e4e7',
    tread: '#52525b',
    road: '#e4e4e7',
    chassis: '#ffffff',
    arm: '#d4d4d8',
    damper: '#e4e4e7',
    joint: '#ffffff',
    ply: '#d4d4d8',
    plyFace: 'rgba(255, 255, 255, 0.94)',
    bore: '#a1a1aa',
    flankLit: '#c4c4ca',
    flankShade: '#a1a1aa',
  },
  ramp: ramp([226, 226, 230], [240, 220, 150], [245, 197, 24], [222, 132, 8]),
  lineRamp: ramp([82, 82, 91], [82, 82, 91], [82, 82, 91], [180, 83, 9], [180, 83, 9]),
  steel: ['#c4c4ca', '#ffffff', '#d4d4d8', '#a1a1aa'],
  ball: ['#ffffff', '#a1a1aa'],
  meshOpacity: 0.62,
  glowShare: 0.5,
  glowLimit: 0.32,
  outline: '#18181b',
  fiberA: ['#18181b', '#3f3f46', '#71717a', '#d4d4d8'],
  fiberB: ['#b45309', '#d97706', '#f5c518', '#fff3c4'],
  resin: [245, 197, 24],
  resinCrest: [217, 119, 6],
  resinEdge: '230, 178, 74',
  scene: {
    line: '180, 83, 9',
    far: '82, 82, 91',
    heat: '245, 197, 24',
    core: '24, 24, 27',
    graphite: '113, 113, 122',
    pulse: '180, 83, 9',
    lineBoost: 1.6,
  },
  cursor: { rim: [180, 83, 9], body: [245, 197, 24], rimBoost: 1.8, bodyBoost: 3 },
};

const root = document.documentElement;
const read = () => (root.dataset.theme === 'light' ? LIGHT : DARK);
const listeners = new Set<() => void>();

/** The palette of the theme on screen right now. Read `.current` inside the drawing code. */
export const canvasTheme: { current: CanvasPalette } = { current: read() };

new MutationObserver(() => {
  const next = read();
  if (next === canvasTheme.current) return;
  canvasTheme.current = next;
  listeners.forEach((listener) => listener());
}).observe(root, { attributeFilter: ['data-theme'] });

/**
 * Live palette as a ref, for requestAnimationFrame loops. `onChange` runs right after a
 * theme switch, for canvases that are at rest; it must be stable.
 */
export function useCanvasTheme(onChange?: () => void): Readonly<typeof canvasTheme> {
  useEffect(() => {
    if (!onChange) return;
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  }, [onChange]);
  return canvasTheme;
}

/** Colour for a value from 0 to 1 on one of the palette's ramps. */
export const onRamp = (colours: string[], value: number) =>
  colours[Math.round(Math.max(0, Math.min(1, value)) * RAMP_STEPS)];
