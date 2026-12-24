import { PHYSICS } from './physicsConfig';

/**
 * Liquid that wells up inside a button on hover, with a domed meniscus.
 * Give the button the `liquid` class and place this first inside it. Tones:
 * 'amber' for outlined buttons, 'bright' for solid yellow ones, 'thin' for a light tint.
 */
export function LiquidFill({ tone = 'amber' }: { tone?: 'amber' | 'bright' | 'thin' }) {
  if (!PHYSICS.liquidButtons.enabled) return null;
  return (
    <span aria-hidden className={`liquid-cavity liquid-${tone}`}>
      <span />
      <span />
    </span>
  );
}
