import styles from './Item.module.css';

import { useRef, type MouseEvent } from 'react';
import {
  motion,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionStyle,
} from 'framer-motion';

import GlassSlider from '@/components/GlassSlider';
import { useGlassSlider } from '@/components/GlassSlider/useGlassSlider';
import { TrendingUp, TrendingUpDown } from '@/components/Icons';

type Props = {
  checked: boolean;
  disabled: boolean;
  trend: string | null;
  onChange: (checked: boolean) => void;
};

const LENS_SIZE = 0.64;

export default function ChartSwitch({
  checked,
  disabled,
  trend,
  onChange,
}: Props) {
  const reduceMotion = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const slid = useRef(false);

  const {
    target,
    motion: lens,
    handlers,
  } = useGlassSlider<HTMLButtonElement>({
    index: checked ? 1 : 0,
    count: 2,
    size: LENS_SIZE,
    disabled,
    track,
    onSlide: (index) => {
      slid.current = true;
      onChange(index === 1);
    },
  });

  /* Change color over time once the lens crosses the middle. */
  const side = useTransform<number, number>(lens.position, (value) =>
    value > 0.5 ? 1 : 0,
  );
  const fade = useSpring(side, { stiffness: 170, damping: 26 });
  const on = reduceMotion ? side : fade;

  /* Taps and keys toggle here. Skip the click that ends a drag. */
  function toggle(event: MouseEvent) {
    const endsDrag = slid.current && event.detail !== 0;
    slid.current = false;
    if (!endsDrag) onChange(!checked);
  }

  return (
    <button
      ref={target}
      type='button'
      role='switch'
      aria-label='Buy / Sell chart'
      aria-checked={checked}
      title={
        disabled
          ? 'MAX history only includes price'
          : 'Show separate buy and sell prices'
      }
      className={styles.chartSwitch}
      data-trend={trend ?? 'pending'}
      disabled={disabled}
      onClick={toggle}
      {...handlers}
      onPointerDown={(event) => {
        slid.current = false;
        handlers.onPointerDown(event);
      }}
    >
      <GlassSlider
        track={track}
        motion={lens}
        count={2}
        size={LENS_SIZE}
        variant='switch'
        className={styles.switchTrack}
        style={{ '--on': on } as MotionStyle}
        icon={
          checked ? (
            <TrendingUpDown size={16} />
          ) : (
            <motion.span
              className={styles.switchIcon}
              initial={false}
              animate={{ scaleY: trend === 'down' ? -1 : 1 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 420, damping: 26 }
              }
            >
              <TrendingUp size={16} />
            </motion.span>
          )
        }
      />
    </button>
  );
}
