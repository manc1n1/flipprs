import styles from './GlassSlider.module.css';

import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import {
  motion,
  useTransform,
  useVelocity,
  type MotionStyle,
} from 'framer-motion';

import { fillTrack, paintLabels, paintNeighbors, paintTrack } from './paint';
import type { GlassSliderMotion } from './useGlassSlider';
import Glass from '@/components/Glass';
import { GLASS_PIXEL, type GlassShape } from '@/components/Glass/lens';
import { startGlass, type PaintGlass } from '@/components/Glass/refract';

type Props = {
  track: RefObject<HTMLDivElement | null>;
  motion: GlassSliderMotion;
  count: number;
  variant?: keyof typeof SHAPES;
  size: number;
  className?: string;
  style?: MotionStyle;
  icon?: ReactNode;
  magnified?: ReactNode;
  children?: ReactNode;
};

const SHAPES = {
  labels: { axes: [1, 0], maxRim: 999, grain: GLASS_PIXEL },
  switch: {
    rim: 0.3,
    profile: 3.2,
    dispersion: 0,
    grain: GLASS_PIXEL,
    zoom: [0.87, 0.78],
  },
} satisfies Record<string, Partial<GlassShape>>;

const LIFTED = 0.005;

const sliders = new Set<Element>();

export default function GlassSlider({
  track,
  motion: { position, lift },
  count,
  size,
  variant = 'labels',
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

    const paint: PaintGlass = (context) => {
      const others = [...sliders].filter((slider) => slider !== element);
      if (variant === 'switch') fillTrack(context, element);
      else paintTrack(context, element, glass.parentElement!);
      paintNeighbors(context, others, glass);
      paintLabels(context, element);
    };

    function update(value: number) {
      if (value > LIFTED && !stop) {
        stop = startGlass(glass!, paint, {
          getStrength: () => lift.get(),
          shape: SHAPES[variant],
        });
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
  }, [lift, track, variant]);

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
