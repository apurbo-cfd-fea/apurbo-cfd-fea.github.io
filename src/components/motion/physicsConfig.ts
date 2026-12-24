/**
 * PHYSICS SETTINGS: cursor, scroll channel, vortex bands, laminate, card heat, thesis
 * and project visuals, and liquid buttons. Every effect has `enabled`: set it to false to switch it off.
 * Ticker, magnet, parallax and entrance settings are in config.ts.
 */
import type { AnimationId } from '../../types';

/**
 * 'native-with-halo'  normal system arrow, with the fluid bubble trailing behind it
 * 'droplet-core'      small amber droplet replaces the arrow, bubble trails behind it
 * 'vortex-ring'       normal system arrow, with an open ring of rotating swirls and no body
 */
export type FluidCursorMode = 'native-with-halo' | 'droplet-core' | 'vortex-ring';

interface FluidCursorConfig {
  /** false: no cursor effect at all, on any device. */
  enabled: boolean;
  mode: FluidCursorMode;
  /** Diameter of the bubble at rest, in px. 34 to 42 looks best. */
  haloSize: number;
  /** Higher follows the pointer more tightly. */
  springStiffness: number;
  /** Higher settles sooner; lower drifts and rebounds more. */
  springDamping: number;
  /** Longest the bubble may stretch in fast motion. 1.35 is 35% longer, 1 never stretches. */
  stretchFactor: number;
  /** The two slow swirls on the rim. 'vortex-ring' always draws them. */
  enableVortexArcs: boolean;
  /** The pressure ring sent out by a click. */
  enableClickRipple: boolean;
  /** Overall strength of the bubble, 0 to 1. */
  opacity: number;
}

export const PHYSICS = {
  fluidCursor: {
    enabled: true,
    mode: 'native-with-halo', // or 'droplet-core' or 'vortex-ring'
    haloSize: 38,
    springStiffness: 700,
    springDamping: 46,
    stretchFactor: 1.35,
    enableVortexArcs: true,
    enableClickRipple: true,
    opacity: 1,
  } as FluidCursorConfig,

  /** Glass channel on the right edge, and the thin progress bar on phones and tablets. */
  scrollRail: {
    enabled: true,
    /** Reynolds number shown per px/s of scroll speed. Higher turns turbulent sooner. */
    reSensitivity: 1.4,
    /** Below this the readout says LAM. */
    laminarBelow: 1500,
    /** Above this it says TRB, the profile flattens and eddies are shed. Between: TRN. */
    turbulentAbove: 2800,
    /** How far the velocity profile bows at speed, in px. */
    profileBow: 15,
    /** How quickly the scroll speed is smoothed. Lower is calmer. */
    velocitySpring: { stiffness: 110, damping: 22 },
    eddies: true,
    clickPulse: true,
  },

  /** Streamlines around the profile photo. */
  heroFlow: {
    /** false: still lines. */
    enabled: true,
    /** Free-stream speed, in cylinder radii per second. */
    speed: 0.42,
    /** How far the lines waver above, below and behind the photo. 0 is smooth laminar flow. */
    turbulence: 0.15,
    /** Bright streaks riding each line, and how many seconds of travel each one shows. */
    streaks: 4,
    streakLength: 1.1,
  },

  /** Wake dividers between sections. */
  vortexWake: {
    enabled: true,
    height: 88,
    /** Flow speed at rest, in px/s. */
    flowSpeed: 62,
    /** Vortex pairs shed per second at rest. */
    sheddingRate: 0.52,
    /** Swirl strength. 0 leaves straight streamlines. */
    swirl: 1,
    /** Extra speed at a fast scroll: 3 means up to 4x. */
    scrollBoost: 3,
    /** How far the pointer bends the wake, in px. */
    steer: 16,
    /** 0 to 1. */
    opacity: 0.6,
  },

  /** Four-ply stack beside "Research interests". */
  laminate: {
    enabled: true,
    /** Gap between plies when fully exploded, in px. */
    explodeGap: 40,
    /** Sideways travel of a hovered ply, in px. */
    slide: 20,
  },

  /** Heat rings that spread from the pointer inside cards and rows. */
  isotherm: {
    enabled: true,
    /** Strength of the rings: 1 peaks at 0.16 alpha, 0.5 halves it. */
    intensity: 1,
    /** Diameter of the heated area, in px. */
    size: 560,
    /** Lower spreads more slowly. */
    diffusion: { stiffness: 70, damping: 18 },
  },

  /** Card tilt under the pointer. */
  tilt: { enabled: true, maxDegrees: 3.5, spring: { stiffness: 190, damping: 15, mass: 0.7 } },

  /** Live hybrid-composite visual in the thesis section. */
  thesis: {
    /** false: a still exploded drawing. */
    enabled: true,
    speed: 1,
    /** Strength of the pointer's effect. */
    reaction: 1,
    /** Tows woven in each direction. 7 to 11 looks best. */
    tows: 9,
    /** Distance between the layers when scrolled fully apart. */
    explodeHeight: 62,
    /** How far the pointer turns the panel, in degrees. */
    tiltDegrees: 7,
    /** Brightness of the matrix layer and its flowing consolidation wave, 0 to 1.5. */
    matrixGlow: 1,
    /** Brightness of the junctions as load passes through them, 0 to 1.5. */
    junctionGlow: 1,
  },

  /** Live visuals above every project and planned-research title. */
  projectVisuals: {
    /** false: every visual becomes a still drawing. */
    enabled: true,
    /** Overall speed. */
    speed: 1,
    /** Strength of the pointer's effect. */
    reaction: 1,
    /** Extra speed for single visuals: 0.5 is half speed, 2 is double. */
    speedOf: {
      // 'rc-suspension': 0.8,
    } as Partial<Record<AnimationId, number>>,
  },

  /** Liquid that rises inside buttons on hover. */
  liquidButtons: { enabled: true },
};