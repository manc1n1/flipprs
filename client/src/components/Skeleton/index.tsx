import type { CSSProperties } from 'react';
import styles from './Skeleton.module.css';

type SkeletonProps = Pick<CSSProperties, 'width' | 'height' | 'borderRadius'>;

export function Skeleton({
  width = '100%',
  height = '1em',
  borderRadius = '0.375rem',
}: SkeletonProps) {
  return (
    <span
      aria-hidden='true'
      className={styles.bone}
      style={{ width, height, borderRadius }}
    />
  );
}

export function LoadingStatus({ children }: { children: string }) {
  return (
    <span
      role='status'
      className={styles.status}
    >
      {children}
    </span>
  );
}
