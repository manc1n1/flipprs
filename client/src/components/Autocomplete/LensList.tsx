import styles from './Autocomplete.module.css';

import {
  forwardRef,
  useContext,
  useLayoutEffect,
  type HTMLAttributes,
} from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';

import { LensContext, type LensProps } from './lensContext';

const MAX_SLIDE_ROWS = 5;

function Lens({ index, count, height }: LensProps) {
  const reduced = useReducedMotion();
  const position = useMotionValue(index);
  const tail = useSpring(position, { stiffness: 310, damping: 21, mass: 0.85 });

  const transform = useTransform(() => {
    const clamp = (value: number) => Math.max(0, Math.min(count - 1, value));
    const head = clamp(position.get());
    const lag = reduced ? 0 : head - tail.get();
    const back = clamp(head - Math.tanh(lag * 1.25) * 0.95);
    const stretch = Math.abs(head - back);
    const center = (head + back) / 2;
    return `translateY(${center * 100}%) scale(${1 - stretch * 0.05}, ${1 + stretch})`;
  });

  useLayoutEffect(() => {
    const distance = Math.abs(index - position.get());
    if (distance === 0) return;
    if (reduced || distance > MAX_SLIDE_ROWS) {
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
  }, [index, position, tail, reduced]);

  return (
    <motion.div
      aria-hidden='true'
      className={styles.lens}
      style={{ height, transform }}
    />
  );
}

export const LensList = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(function LensList({ children, ...props }, ref) {
  const lens = useContext(LensContext);

  return (
    <div
      ref={ref}
      {...props}
    >
      {lens.index >= 0 && lens.index < lens.count && <Lens {...lens} />}
      {children}
    </div>
  );
});
