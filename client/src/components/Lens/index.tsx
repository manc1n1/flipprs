import styles from './Lens.module.css';

import { useLayoutEffect } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';

export type LensProps = {
  index: number;
  count: number;
  height: number | string;
  axis?: 'x' | 'y';
  className?: string;
  maxSlide?: number;
  position?: MotionValue<number>;
  lift?: MotionValue<number>;
  held?: boolean;
};

export default function Lens({
  index,
  count,
  height,
  axis = 'y',
  className = '',
  maxSlide = Infinity,
  position: dragPosition,
  lift,
  held = false,
}: LensProps) {
  const reduced = useReducedMotion();
  const ownPosition = useMotionValue(index);
  const position = dragPosition ?? ownPosition;
  const tail = useSpring(position, { stiffness: 310, damping: 21, mass: 0.85 });

  const transform = useTransform(() => {
    const clamp = (value: number) => Math.max(0, Math.min(count - 1, value));
    const head = clamp(position.get());
    const lag = reduced ? 0 : head - tail.get();
    const back = clamp(head - Math.tanh(lag * 1.25) * 0.95);
    const stretch = Math.abs(head - back);
    const center = (head + back) / 2;
    if (axis === 'y') {
      return `translateY(${center * 100}%) scaleY(${1 + stretch})`;
    }

    if (!lift) return `translateX(${center * 100}%) scaleX(${1 + stretch})`;

    const raised = reduced ? 0 : lift.get();
    const width = 1 + stretch + raised * 0.22;
    const thickness = 1 + raised * 0.53 - stretch * (0.22 - raised * 0.12);
    return `translateX(${center * 100}%) scale(${width}, ${thickness})`;
  });

  useLayoutEffect(() => {
    const distance = Math.abs(index - position.get());
    if (held || distance === 0) return;
    if (reduced || distance > maxSlide) {
      position.jump(index);
      tail.jump(index);
      return;
    }
    const animation = animate(position, index, {
      type: 'spring',
      stiffness: 520,
      damping: 38,
      mass: 0.85,
    });
    return () => animation.stop();
  }, [index, held, maxSlide, position, tail, reduced]);

  return (
    <motion.div
      aria-hidden='true'
      className={`${styles.lens} ${className}`}
      style={{ height, transform }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
    />
  );
}
