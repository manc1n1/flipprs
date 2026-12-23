import styles from './Item.module.css';

import { useId, useRef } from 'react';

import GlassSlider from '@/components/GlassSlider';
import { GLASS_LABEL } from '@/components/GlassSlider/paint';
import { useGlassSlider } from '@/components/GlassSlider/useGlassSlider';

import type { TTIME_RANGE_KEY } from '@/types/chart';

import { TIME_RANGE_ORDER } from '@/constants';

type Props = {
  range: TTIME_RANGE_KEY;
  loading: boolean;
  onChange: (range: TTIME_RANGE_KEY) => void;
};

const COUNT = TIME_RANGE_ORDER.length;
const LENS_SIZE = 1 / COUNT;

export default function TimeRangeMenu({ range, loading, onChange }: Props) {
  const name = useId();
  const track = useRef<HTMLDivElement>(null);
  const selected = TIME_RANGE_ORDER.indexOf(range);

  function select(index: number) {
    const inputs = track.current?.querySelectorAll('input');
    inputs?.[index].focus({ preventScroll: true });
    onChange(TIME_RANGE_ORDER[index]);
  }

  const { target, motion, handlers } = useGlassSlider<HTMLDivElement>({
    index: selected,
    count: COUNT,
    size: LENS_SIZE,
    disabled: loading,
    track,
    onSlide: select,
    onTap: select,
  });

  return (
    <div
      ref={target}
      role='radiogroup'
      aria-label='Chart time range'
      aria-busy={loading}
      className={styles.rangeMenu}
      {...handlers}
    >
      <GlassSlider
        track={track}
        motion={motion}
        count={COUNT}
        size={LENS_SIZE}
        className={styles.rangeTrack}
        magnified={
          <div className={styles.magnifiedRanges}>
            {TIME_RANGE_ORDER.map((key) => (
              <span
                key={key}
                className={styles.rangeLabel}
              >
                {key}
              </span>
            ))}
          </div>
        }
      >
        {TIME_RANGE_ORDER.map((key) => (
          <label
            key={key}
            className={styles.rangeButton}
          >
            <input
              className={styles.controlInput}
              type='radio'
              name={name}
              value={key}
              checked={range === key}
              onChange={() => onChange(key)}
              disabled={loading && key !== range}
            />
            <span
              className={styles.rangeLabel}
              {...GLASS_LABEL}
            >
              {key}
            </span>
          </label>
        ))}
      </GlassSlider>
    </div>
  );
}
