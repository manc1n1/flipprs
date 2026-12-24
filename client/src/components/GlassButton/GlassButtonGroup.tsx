import styles from './GlassButton.module.css';

import type { ComponentProps } from 'react';

import GlassGroup from '@/components/Glass/GlassGroup';

export default function GlassButtonGroup({
  className = '',
  ...props
}: ComponentProps<typeof GlassGroup>) {
  return (
    <GlassGroup
      className={`${styles.group} ${className}`}
      {...props}
    />
  );
}
