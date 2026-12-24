import styles from './AnimatedHeartIcon.module.css';

import type { CSSProperties } from 'react';

import { HEART_PATH, PixelSvg } from '@/components/Icons';

const FILL = [
  'M9 16h6v2H9zM11 18h2v2h-2z',
  'M7 14h10v3H7z',
  'M5 12h14v3H5z',
  'M3 10h18v3H3z',
  'M3 8h18v3H3z',
  'M3 6h18v3H3z',
  'M5 4h4v3H5zM15 4h4v3h-4z',
];

const SPARKS = [
  { d: 'M1 0h2v2H1z', x: -3, y: -3 },
  { d: 'M11 1h2v2h-2z', x: 0, y: -4 },
  { d: 'M21 0h2v2h-2z', x: 3, y: -3 },
  { d: 'M3 17h2v2H3z', x: -3, y: 3 },
  { d: 'M19 17h2v2h-2z', x: 3, y: 3 },
];

const HALVES = [
  {
    className: styles.left,
    d: 'M5 2h4v2h2v4H9v2h2v2h2v2h-2v2h2v2h-2v2H9v-2H7v-2H5v-2H3v-2H1V6h2V4h2z',
  },
  {
    className: styles.right,
    d: 'M15 2h4v2h2v2h2v6h-2v2h-2v2h-2v2h-2v2h-2v2h-2v-4h2v-2h-2v-2h2v-2h-2v-2H9V8h2V6h2V4h2z',
  },
];

interface IAnimatedHeartIconProps {
  isFilled: boolean;
  isAnimated: boolean;
}

const AnimatedHeartIcon = ({
  isFilled,
  isAnimated,
}: IAnimatedHeartIconProps) => (
  <PixelSvg
    aria-hidden='true'
    width={24}
    height={24}
    className={`${styles.heart} ${isFilled ? styles.filled : ''} ${isAnimated ? styles.animated : ''}`}
  >
    <path
      className={styles.outline}
      d={HEART_PATH}
    />
    {FILL.map((d, index) => (
      <path
        key={d}
        className={styles.fill}
        style={{ '--step': index } as CSSProperties}
        d={d}
      />
    ))}
    {isFilled &&
      isAnimated &&
      SPARKS.map(({ d, x, y }) => (
        <path
          key={d}
          className={styles.spark}
          style={{ '--x': `${x}px`, '--y': `${y}px` } as CSSProperties}
          d={d}
        />
      ))}
    {!isFilled &&
      isAnimated &&
      HALVES.map(({ className, d }) => (
        <path
          key={className}
          className={className}
          d={d}
        />
      ))}
  </PixelSvg>
);

export default AnimatedHeartIcon;
