import styles from './GlassButton.module.css';

import type { AriaAttributes, MouseEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

import { usePull } from './usePull';

import Glass from '@/components/Glass';

const MotionLink = motion.create(Link);

type Props = Pick<AriaAttributes, 'aria-label' | 'aria-expanded'> & {
  title?: string;
  icon: ReactNode;
  className?: string;
  children?: ReactNode;
} & (
    | { to: string; current?: boolean; onClick?: (event: MouseEvent) => void }
    | { to?: never; current?: never; onClick: (event: MouseEvent) => void }
  );

export default function GlassButton({
  to,
  icon,
  current,
  onClick,
  className = '',
  children,
  ...rest
}: Props) {
  const pull = usePull();

  const shared = {
    'data-glass-button': true,
    className: `${styles.button} ${className}`,
    ...rest,
    ...pull,
  };
  const content = (
    <>
      <Glass className={styles.glass} />
      {icon}
      {children && (
        <span className={styles.label}>
          <span>{children}</span>
        </span>
      )}
    </>
  );

  if (to === undefined) {
    return (
      <motion.button
        type='button'
        onClick={onClick}
        {...shared}
      >
        {content}
      </motion.button>
    );
  }

  return (
    <MotionLink
      aria-current={current ? 'page' : undefined}
      draggable={false}
      to={to}
      onClick={onClick}
      {...shared}
    >
      {content}
    </MotionLink>
  );
}
