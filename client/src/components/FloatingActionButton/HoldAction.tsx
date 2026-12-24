import styles from './FloatingActionButton.module.css';

import type { MouseEvent, ReactNode } from 'react';
import { motion, useTransform, type MotionStyle } from 'framer-motion';

import { useHold, type THoldEffect } from './useHold';

import GlassButton from '@/components/GlassButton';

interface IHoldActionProps {
  icon: ReactNode;
  label: string;
  holdEffect?: THoldEffect;
  isArmed: boolean;
  onArm: () => void;
  onConfirm: () => void;
}

const HoldAction = ({
  icon,
  label,
  holdEffect,
  isArmed,
  onArm,
  onConfirm,
}: IHoldActionProps) => {
  const { progress, openness, x, scale, holdProps } = useHold<HTMLDivElement>(
    isArmed,
    onConfirm,
    holdEffect,
  );
  const clipPath = useTransform(
    progress,
    (value) => `inset(0 ${(1 - value) * 100}% 0 0)`,
  );

  const currentLabel = isArmed ? `Hold to ${label.toLowerCase()}` : label;

  const handleClick = (e: MouseEvent) => {
    if (!isArmed) onArm();
    else if (e.detail === 0) onConfirm();
  };

  return (
    <>
      <motion.div
        className={styles.action}
        style={{ '--hold': openness, x, scale } as MotionStyle}
        {...holdProps}
      >
        <GlassButton
          className={`${styles.danger} ${isArmed ? styles.armed : ''}`}
          aria-label={currentLabel}
          title={currentLabel}
          onClick={handleClick}
          icon={
            <>
              <motion.span
                className={styles.fill}
                style={{ clipPath }}
              />
              {icon}
            </>
          }
        />
      </motion.div>
      {isArmed && (
        <button
          type='button'
          tabIndex={-1}
          className={styles.visuallyHidden}
          onClick={onConfirm}
        >
          {`Confirm ${label.toLowerCase()}`}
        </button>
      )}
    </>
  );
};

export default HoldAction;
