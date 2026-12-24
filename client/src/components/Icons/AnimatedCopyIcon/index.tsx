import styles from './AnimatedCopyIcon.module.css';

import type { CSSProperties } from 'react';

import { PixelSvg } from '@/components/Icons';

const TICK = [
  'M10 13h2v2h-2z',
  'M12 15h2v2h-2z',
  'M14 13h2v2h-2z',
  'M16 11h2v2h-2z',
];

const AnimatedCopyIcon = ({ isCopied }: { isCopied: boolean }) => (
  <PixelSvg
    aria-hidden='true'
    width={24}
    height={24}
    className={isCopied ? styles.copied : undefined}
  >
    <path d='M4 2h12v2H4zM2 4h2v12H2zM4 16h2v2H4zM16 4h2v2h-2z' />
    <path
      className={styles.page}
      d='M8 6h12v2H8zM6 8h2v12H6zM8 20h12v2H8zM20 8h2v12h-2z'
    />
    {isCopied &&
      TICK.map((d, index) => (
        <path
          key={d}
          className={styles.tick}
          style={{ '--step': index } as CSSProperties}
          d={d}
        />
      ))}
  </PixelSvg>
);

export default AnimatedCopyIcon;
