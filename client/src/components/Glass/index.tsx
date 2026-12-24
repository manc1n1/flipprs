import styles from './Glass.module.css';

import type { ReactNode, Ref } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

type Props = Omit<HTMLMotionProps<'div'>, 'children'> & {
  canvas?: Ref<HTMLCanvasElement>;
  children?: ReactNode;
};

export default function Glass({
  canvas,
  className = '',
  children,
  ...props
}: Props) {
  return (
    <motion.div
      aria-hidden='true'
      className={`${styles.glass} ${className}`}
      {...props}
    >
      <div className={styles.shadow} />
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
      <div className={styles.rim} />
    </motion.div>
  );
}
