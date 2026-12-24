import styles from './AnimatedBreakingHeartIcon.module.css';

import type { CSSProperties } from 'react';

import { PixelSvg } from '@/components/Icons';

const HALVES = [
  {
    className: styles.left,
    outline:
      'M5 2h4v2H5zM3 4h2v2H3zM9 4h2v2H9zM11 6h2v2h-2zM1 6h2v6H1zM3 12h2v2H3zM5 14h2v2H5zM7 16h2v2H7zM9 18h2v2H9zM11 20h2v2h-2z',
  },
  {
    className: styles.right,
    outline:
      'M15 2h4v2h-4zM19 4h2v2h-2zM13 4h2v2h-2zM11 6h2v2h-2zM21 6h2v6h-2zM19 12h2v2h-2zM17 14h2v2h-2zM15 16h2v2h-2zM13 18h2v2h-2zM11 20h2v2h-2z',
  },
];

const CRACK = [
  'M9 8h2v2H9z',
  'M11 10h2v2h-2z',
  'M13 12h2v2h-2z',
  'M11 14h2v2h-2z',
  'M11 16h2v2h-2z',
];

const AnimatedBreakingHeartIcon = ({
  className = '',
}: {
  className?: string;
}) => (
  <PixelSvg
    aria-hidden='true'
    className={`${styles.heart} ${className}`}
  >
    {HALVES.map((half) => (
      <g
        key={half.className}
        className={half.className}
      >
        <path d={half.outline} />
        {CRACK.map((d, index) => (
          <path
            key={d}
            className={styles.crack}
            style={{ '--step': index } as CSSProperties}
            d={d}
          />
        ))}
      </g>
    ))}
  </PixelSvg>
);

export default AnimatedBreakingHeartIcon;
