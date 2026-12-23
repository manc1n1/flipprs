import styles from './GlassSlider.module.css';

import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import {
  motion,
  useTransform,
  useVelocity,
  type MotionStyle,
} from 'framer-motion';

import Glass from '@/components/Glass';
import { startGlass, zoom, type GlassLayer } from '@/components/Glass/refract';

import { paintLabels, paintNeighbors, paintTrack } from './paint';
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

const LIFTED = 0.005;

const sliders = new Set<Element>();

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
  const canvas = useRef<HTMLCanvasElement>(null);
  const zIndex = useTransform(lift, (value) => (value > LIFTED ? 1 : 0));
  const velocity = useVelocity(position);
  const stretch = useTransform(velocity, (value) =>
    Math.tanh(Math.abs(value) / 14),
  );

  useEffect(() => {
    const element = track.current;
    const glass = canvas.current;
    if (!element || !glass) return;
    sliders.add(element);
    let stop: (() => void) | null = null;

    const layers: GlassLayer[] = [
      {
        paint: (context) => paintTrack(context, element, glass.parentElement!),
        bend: zoom(1, 0.77),
      },
      {
        paint: (context) =>
          paintNeighbors(
            context,
            [...sliders].filter((slider) => slider !== element),
            glass,
          ),
        bend: zoom(0.88),
        blur: 1.5,
      },
      {
        paint: (context) => paintLabels(context, element),
        bend: zoom(1.12),
        curve: zoom(0.95, 0.78),
      },
    ];

    function update(value: number) {
      if (value > LIFTED && !stop) {
        stop = startGlass(glass!, layers, () => lift.get());
      } else if (value <= LIFTED && stop) {
        stop();
        stop = null;
        glass!.width = 0;
      }
    }

    update(lift.get());
    const unsubscribe = lift.on('change', update);
    return () => {
      unsubscribe();
      stop?.();
      sliders.delete(element);
    };
  }, [lift, track]);

  return (
    <motion.div
      ref={track}
      className={`${styles.track} ${className}`}
      style={
        {
          ...style,
          zIndex,
          '--size': size,
          '--step': (1 - size) / (count - 1),
          '--position': position,
          '--lift': lift,
          '--stretch': stretch,
        } as MotionStyle
      }
    >
      {children}
      <Glass
        canvas={canvas}
        className={styles.lens}
      >
        <div className={styles.solid} />
        <div className={styles.magnified}>{magnified}</div>
        <div className={styles.icon}>{icon}</div>
      </Glass>
    </motion.div>
  );
}
