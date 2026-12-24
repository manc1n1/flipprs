import styles from './AnimatedTrashIcon.module.css';

import { PixelSvg } from '@/components/Icons';

const AnimatedTrashIcon = () => (
  <PixelSvg
    aria-hidden='true'
    width={24}
    height={24}
    className={styles.icon}
  >
    <path d='M4 8h2v12H4zM18 8h2v12h-2zM6 20h12v2H6z' />
    <path
      className={styles.lid}
      d='M9 2h6v2H9zM7 4h2v2h6V4h2v2h5v2H2V6h5z'
    />
  </PixelSvg>
);

export default AnimatedTrashIcon;
