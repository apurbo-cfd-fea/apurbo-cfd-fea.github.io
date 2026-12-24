import { animate, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { MOTION } from './config';

/**
 * Counts up the number a value starts with: "3.70 / 4.00" runs 0.00 to 3.70 and keeps
 * " / 4.00" still. A value with no leading number, such as "CSWP", is shown as it is.
 */
export function CountUp({ value }: { value: string }) {
  const match = /^(\d+(?:\.\d+)?)(.*)$/.exec(value);
  return match ? <Counter number={match[1]} suffix={match[2]} /> : <>{value}</>;
}

function Counter({ number, suffix }: { number: string; suffix: string }) {
  const node = useRef<HTMLSpanElement>(null);
  const inView = useInView(node, { once: true });
  const reduced = useReducedMotion();
  const decimals = number.split('.')[1]?.length ?? 0;

  useEffect(() => {
    const element = node.current;
    if (!element || reduced) return;
    if (!inView) {
      element.textContent = (0).toFixed(decimals);
      return;
    }
    const counting = animate(0, Number(number), {
      duration: MOTION.count.duration,
      ease: MOTION.reveal.ease,
      onUpdate: (current) => {
        element.textContent = current.toFixed(decimals);
      },
    });
    return () => {
      counting.stop();
      element.textContent = number;
    };
  }, [decimals, inView, number, reduced]);

  return (
    <>
      <span className="sr-only">{number + suffix}</span>
      <span aria-hidden>
        <span ref={node} className="inline-block" style={{ minWidth: `${number.length}ch` }}>
          {number}
        </span>
        {suffix}
      </span>
    </>
  );
}
