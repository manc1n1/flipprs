import styles from './Glass.module.css';

import { useEffect, useLayoutEffect, useRef } from 'react';
import {
  animate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';

import Glass from '.';
import { bendItems, type BendOptions } from './bendItems';

export type GlassHighlightProps = {
  index: number;
  count: number;
  height: number | string;
  className?: string;
  maxSlide?: number;
  bendOptions?: BendOptions;
};

export default function GlassHighlight({
  index,
  count,
  height,
  className = '',
  maxSlide = Infinity,
  bendOptions,
}: GlassHighlightProps) {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const position = useMotionValue(index);
  const tail = useSpring(position, { stiffness: 310, damping: 21, mass: 0.85 });
  const bend = useMotionValue(0);

  const transform = useTransform(() => {
    const clamp = (value: number) => Math.max(0, Math.min(count - 1, value));
    const head = clamp(position.get());
    const lag = reduced ? 0 : head - tail.get();
    const back = clamp(head - Math.tanh(lag * 1.25) * 0.95);
    const stretch = Math.abs(head - back);
    const center = (head + back) / 2;
    return `translateY(${center * 100}%) scaleY(${1 + stretch})`;
  });

  useLayoutEffect(() => {
    const distance = Math.abs(index - position.get());
    const bendTo = (value: number) =>
      animate(bend, value, { type: 'spring', stiffness: 900, damping: 55 });
    if (distance === 0) {
      bendTo(0);
      return;
    }
    if (reduced || distance > maxSlide) {
      position.jump(index);
      tail.jump(index);
      bend.jump(0);
      return;
    }
    bend.set(Math.max(bend.get(), 0.01));
    bendTo(1);
    let arrived = false;
    const animation = animate(position, index, {
      type: 'spring',
      stiffness: 520,
      damping: 38,
      mass: 0.85,
      onUpdate: (value) => {
        if (arrived || Math.abs(index - value) >= 0.05) return;
        arrived = true;
        bendTo(0);
      },
    });
    return () => animation.stop();
  }, [index, maxSlide, position, tail, bend, reduced]);

  useEffect(() => {
    if (canvas.current) return bendItems(canvas.current, bend, bendOptions);
  }, [bend, bendOptions]);

  // Most rows start with an icon, which would cover a glint in that corner.
  return (
    <Glass
      canvas={canvas}
      glints='end'
      className={`${styles.highlight} ${className}`}
      style={{ height, transform }}
      initial={{ '--lift': 0 }}
      animate={{ '--lift': 1 }}
      exit={{ '--lift': 0 }}
      transition={{ duration: 0.15 }}
    />
  );
}
