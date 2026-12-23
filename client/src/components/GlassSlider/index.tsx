import styles from './GlassSlider.module.css';

import type { ReactNode, RefObject } from 'react';
import {
  motion,
  useTransform,
  useVelocity,
  type MotionStyle,
} from 'framer-motion';

import type { GlassSliderMotion } from './useGlassSlider';

type Props = {
  track: RefObject<HTMLDivElement | null>;
  motion: GlassSliderMotion;
  count: number;
  size: number;
  className?: string;
  style?: MotionStyle;
  icon?: ReactNode;
  magnified?: ReactNode;
  children?: ReactNode;
};

export default function GlassSlider({
  track,
  motion: { position, lift },
  count,
  size,
  className = '',
  style,
  icon,
  magnified,
  children,
}: Props) {
  const velocity = useVelocity(position);
  const stretch = useTransform(velocity, (value) =>
    Math.tanh(Math.abs(value) / 14),
  );

  return (
    <motion.div
      ref={track}
      className={`${styles.track} ${className}`}
      style={
        {
          ...style,
          '--size': size,
          '--step': (1 - size) / (count - 1),
          '--position': position,
          '--lift': lift,
          '--stretch': stretch,
        } as MotionStyle
      }
    >
      {children}
      <div
        className={styles.lens}
        aria-hidden='true'
      >
        <div className={styles.refraction}>
          <div className={styles.bar} />
          <div className={styles.slot} />
          <div className={styles.slot} />
        </div>
        <div className={styles.solid} />
        <div className={styles.magnified}>{magnified}</div>
        <div className={styles.icon}>{icon}</div>
        <div className={styles.rim} />
      </div>
    </motion.div>
  );
}
