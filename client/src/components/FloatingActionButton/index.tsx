import styles from './FloatingActionButton.module.css';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion } from 'framer-motion';

import HoldAction from './HoldAction';
import type { THoldEffect } from './useHold';

import GlassButton from '@/components/GlassButton';
import GlassButtonGroup from '@/components/GlassButton/GlassButtonGroup';

import { useClickOutside } from '@/hooks/useClickOutside';

export interface IFABAction {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  mustHold?: boolean;
  holdEffect?: THoldEffect;
}

interface IFABProps {
  actions: IFABAction[];
  icon: ReactNode;
  label: string;
  closeLabel: string;
}

const TUCKED = {
  marginRight: '-4.125rem',
  opacity: 0,
};
const SPREAD = { marginRight: '0rem', opacity: 1 };
const SPLIT = { type: 'spring', stiffness: 260, damping: 24 } as const;
const MERGE = { duration: 0.3, ease: [0.5, 0, 0.3, 1] } as const;

const FloatingActionButton = ({
  actions: currentActions,
  icon,
  label,
  closeLabel,
}: IFABProps) => {
  const reduced = useReducedMotion();
  const container = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isShown, setIsShown] = useState(false);

  const [armed, setArmed] = useState<string | null>(null);

  const [closingActions, setClosingActions] = useState(currentActions);
  const actions = isOpen ? currentActions : closingActions;

  const open = () => {
    setIsShown(true);
    setIsOpen(true);
  };
  const close = useCallback(() => {
    if (!isOpen) return;
    setClosingActions(currentActions);
    setIsOpen(false);
    setArmed(null);
  }, [currentActions, isOpen]);

  useClickOutside(container, close);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      close();
      container.current?.querySelector<HTMLElement>('[aria-expanded]')?.focus();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [close, isOpen]);

  return (
    <div
      ref={container}
      className={styles.container}
      style={{ '--buttons-beside': actions.length } as CSSProperties}
    >
      <GlassButtonGroup
        className={styles.group}
        count={isShown ? actions.length + 1 : 1}
        meltOn={`${isOpen} ${isShown} ${actions.length}`}
      >
        <GlassButton
          className={`${styles.main} ${isOpen ? styles.mainOpen : ''}`}
          aria-label={isOpen ? closeLabel : label}
          aria-expanded={isOpen}
          onClick={isOpen ? close : open}
          icon={
            <motion.span
              className={styles.icon}
              animate={{ rotate: isOpen ? 45 : 0 }}
            >
              {icon}
            </motion.span>
          }
        />
        {isShown &&
          actions.map((action, index) => {
            const run = () => {
              close();
              action.onClick();
            };

            return (
              <motion.div
                key={action.label}
                className={styles.action}
                inert={!isOpen}
                initial={TUCKED}
                animate={isOpen ? SPREAD : TUCKED}
                transition={reduced ? { duration: 0 } : isOpen ? SPLIT : MERGE}
                onAnimationComplete={() => {
                  if (!isOpen && index === 0) setIsShown(false);
                }}
              >
                {action.mustHold ? (
                  <HoldAction
                    icon={action.icon}
                    label={action.label}
                    holdEffect={action.holdEffect}
                    isArmed={armed === action.label}
                    onArm={() => setArmed(action.label)}
                    onConfirm={run}
                  />
                ) : (
                  <GlassButton
                    aria-label={action.label}
                    title={action.label}
                    icon={action.icon}
                    onClick={run}
                  />
                )}
              </motion.div>
            );
          })}
      </GlassButtonGroup>
    </div>
  );
};

export default FloatingActionButton;
