/**
 * MOTION SETTINGS: tickers, magnets, parallax and entrances. The physics effects (cursor,
 * scroll channel, vortex bands, laminate, card heat, placeholders) are in physicsConfig.ts.
 * Set a value to 0 to switch that effect off (magnet, parallax, ticker boost).
 */
type Bezier = [number, number, number, number];

export const MOTION = {
  /** Buttons that lean toward the pointer. */
  magnet: {
    /** How far from the button's edge the pull starts, in px. */
    reach: 56,
    /** Share of the pointer distance the button travels. */
    strength: 0.28,
    /** Furthest the button may move, in px. */
    maxShift: 12,
    spring: { stiffness: 380, damping: 20, mass: 0.5 },
  },

  /** News tickers. Speeds are px per second at rest. */
  ticker: {
    speed: 60,
    footerSpeed: 34,
    /** Extra speed at a fast scroll: 5 means up to 6x. */
    boost: 5,
    /** Scroll speed, in px per second, that counts as fast. */
    fastScroll: 2400,
  },

  /** Hero layers. Px each one drifts while the hero scrolls away. */
  parallax: { grid: 130, headline: 64, photo: 40 },

  /** Grid light under the pointer. `cell` must match cad-grid in index.css. */
  grid: { cell: 48, light: 560, spring: { stiffness: 170, damping: 26, mass: 0.6 } },

  /** Entrances, in seconds and px. */
  reveal: { duration: 0.42, distance: 24, stagger: 0.06, ease: [0.16, 0.84, 0.3, 1] as Bezier },

  /** Metric counters, in seconds. */
  count: { duration: 1 },
};
