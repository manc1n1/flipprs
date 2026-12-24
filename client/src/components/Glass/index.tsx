import styles from './Glass.module.css';

import type { ReactNode, Ref } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

type Props = Omit<HTMLMotionProps<'div'>, 'children'> & {
  melts?: boolean;
  frosted?: boolean;
  glints?: 'both' | 'end';
  canvas?: Ref<HTMLCanvasElement>;
  children?: ReactNode;
};

export default function Glass({
  melts = false,
  frosted = false,
  glints = 'both',
  canvas,
  className = '',
  children,
  ...props
}: Props) {
  return (
    <motion.div
      aria-hidden='true'
      data-melts={melts || undefined}
      data-frosted={frosted || undefined}
      data-glints={glints}
      className={`${styles.glass} ${frosted ? styles.frosted : ''} ${className}`}
      {...props}
    >
      <div className={styles.edge} />
      {canvas && (
        <canvas
          ref={canvas}
          className={styles.canvas}
        />
      )}
      <div
        data-glass-surface
        className={styles.surface}
      />
      {children && <div className={styles.contents}>{children}</div>}
      <div
        data-glass-rim
        className={styles.rim}
      />
    </motion.div>
  );
}
