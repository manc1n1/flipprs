import styles from './Glass.module.css';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from 'react';
import { useReducedMotion } from 'framer-motion';

import { startMelting, type Melting } from './startMelting';

type Props = {
  className?: string;
  meltOn?: string;
  children: ReactNode;
};

const MeltContext = createContext<((isHeld: boolean) => void) | null>(null);

export default function GlassGroup({
  className = '',
  meltOn,
  children,
}: Props) {
  const reduced = useReducedMotion();
  const group = useRef<HTMLDivElement>(null);
  const melting = useRef<Melting | null>(null);
  const outerMelt = useContext(MeltContext);

  useEffect(() => () => melting.current?.stop(), []);

  const ownMelt = useCallback(
    (isHeld: boolean) => {
      if (reduced || !group.current) return;
      melting.current ??= startMelting(group.current, () => {
        melting.current = null;
      });
      melting.current.wake(isHeld);
    },
    [reduced],
  );
  const melt = outerMelt ?? ownMelt;

  const previous = useRef(meltOn);
  useLayoutEffect(() => {
    if (previous.current === meltOn) return;
    previous.current = meltOn;
    melt(false);
  }, [meltOn, melt]);

  return (
    <MeltContext.Provider value={melt}>
      <div
        ref={group}
        className={`${styles.group} ${className}`}
        onPointerDown={outerMelt ? undefined : () => melt(true)}
      >
        {!outerMelt && (
          <div
            aria-hidden='true'
            data-melt='shape'
            className={styles.melt}
          >
            <div
              hidden
              data-melt='frost'
              className={styles.frosted}
            />
            <canvas data-melt='blocks' />
            <div data-melt='glints' />
          </div>
        )}
        {children}
      </div>
    </MeltContext.Provider>
  );
}
