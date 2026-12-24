import styles from './GlassButton.module.css';

import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

import { usePull } from './usePull';

import Glass from '@/components/Glass';

const MotionLink = motion.create(Link);

type Props = {
  to: string;
  icon: ReactNode;
  current?: boolean;
  children: ReactNode;
};

export default function GlassButton({ to, icon, current, children }: Props) {
  const pull = usePull();

  return (
    <MotionLink
      data-glass-button
      className={styles.button}
      aria-current={current ? 'page' : undefined}
      draggable={false}
      to={to}
      {...pull}
    >
      <Glass className={styles.glass} />
      {icon}
      <span className={styles.label}>
        <span>{children}</span>
      </span>
    </MotionLink>
  );
}
