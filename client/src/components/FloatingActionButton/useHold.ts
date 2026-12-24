import { useCallback, useEffect, useRef } from 'react';
import {
  animate,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
} from 'framer-motion';

const HOLD_SECONDS = 1;
const DRAIN_SECONDS = 0.25;
const SHUT = [1, 0, 0.2, 0];
const SHUT_SECONDS = 0.45;
const TAP = 0.3;
const LOOKS_FULL = 0.95;
const NUDGE = [0, -6, 5, -3, 2, 0];
const NUDGE_SECONDS = 0.4;
const SQUEEZE = 0.04;
const SLOP = 24;

const isPressKey = (key: string) => key === 'Enter' || key === ' ';

export type THoldEffect = (button: HTMLElement) => {
  finished: Promise<unknown>;
  undo: () => void;
};

export function useHold<T extends HTMLElement>(
  isEnabled: boolean,
  onHeld: () => void,
  effect?: THoldEffect,
) {
  const ref = useRef<T>(null);
  const reduced = useReducedMotion();
  const progress = useMotionValue(0);
  const shut = useMotionValue(1);
  const openness = useTransform(() => progress.get() * shut.get());
  const x = useMotionValue(0);
  const scale = useTransform(() =>
    reduced ? 1 : 1 - SQUEEZE * openness.get(),
  );
  const isFinishing = useRef(false);
  const playing = useRef<ReturnType<THoldEffect> | null>(null);
  const filling = useRef<AnimationPlaybackControls | null>(null);
  const press = useRef<AbortController | null>(null);

  const release = useCallback(() => {
    isFinishing.current = false;
    playing.current?.undo();
    playing.current = null;
    press.current?.abort();
    press.current = null;
    filling.current?.stop();
    filling.current = animate(progress, 0, {
      duration: DRAIN_SECONDS,
      onComplete: () => shut.set(1),
    });
  }, [progress, shut]);

  const letGo = useCallback(() => {
    if (isFinishing.current) return;
    if (press.current && progress.get() > LOOKS_FULL) return;
    release();
  }, [progress, release]);

  const letGoOrNudge = () => {
    const isTap = progress.get() < TAP;
    letGo();
    if (isTap && !reduced) animate(x, NUDGE, { duration: NUDGE_SECONDS });
  };

  const finish = async () => {
    isFinishing.current = true;
    press.current?.abort();
    press.current = null;

    if (effect && ref.current && !reduced) {
      const played = effect(ref.current);
      playing.current = played;
      await played.finished;
      if (playing.current !== played) return;
    }

    filling.current = animate(shut, SHUT, {
      duration: reduced ? 0 : SHUT_SECONDS,
      times: [0, 0.45, 0.7, 1],
      ease: ['easeIn', 'easeOut', 'easeIn'],
      onComplete: () => {
        isFinishing.current = false;
        playing.current = null;
        onHeld();
      },
    });
  };

  const hold = () => {
    release();
    filling.current?.stop();
    filling.current = animate(progress, 1, {
      duration: HOLD_SECONDS * (1 - progress.get()),
      ease: 'linear',
      onComplete: () => {
        if (press.current) finish();
      },
    });

    press.current = new AbortController();
    const { signal } = press.current;
    window.addEventListener('blur', letGo, { signal });
    return signal;
  };

  useEffect(() => {
    if (!isEnabled) release();
  }, [isEnabled, release]);

  useEffect(
    () => () => {
      press.current?.abort();
      filling.current?.stop();
      playing.current = null;
    },
    [],
  );

  useEffect(() => {
    const element = ref.current;
    if (!isEnabled || !element) return;

    const handleTouch = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };
    element.addEventListener('touchstart', handleTouch, { passive: false });
    return () => element.removeEventListener('touchstart', handleTouch);
  }, [isEnabled]);

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (!isEnabled || isFinishing.current) return;
    if (e.button !== 0 || !e.isPrimary) return;

    const element = e.currentTarget;
    const { pointerId } = e;
    const signal = hold();

    const handleMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const { clientX: x, clientY: y } = event;
      const box = element.getBoundingClientRect();
      const isInside =
        x > box.left - SLOP &&
        x < box.right + SLOP &&
        y > box.top - SLOP &&
        y < box.bottom + SLOP;
      if (!isInside) release();
    };
    const handleEnd = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      if (event.type === 'pointerup') letGoOrNudge();
      else letGo();
    };

    window.addEventListener('pointermove', handleMove, { signal });
    window.addEventListener('pointerup', handleEnd, { signal });
    window.addEventListener('pointercancel', handleEnd, { signal });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isEnabled || !isPressKey(e.key)) return;
    e.preventDefault();
    if (!e.repeat && !isFinishing.current) hold();
  };

  const handleKeyUp = (e: React.KeyboardEvent) => {
    if (!isEnabled || !isPressKey(e.key)) return;
    e.preventDefault();
    if (press.current) letGoOrNudge();
  };

  return {
    progress,
    openness,
    x,
    scale,
    holdProps: {
      ref,
      onPointerDown: handlePointerDown,
      onKeyDown: handleKeyDown,
      onKeyUp: handleKeyUp,
      onBlur: letGo,
      onContextMenu: (e: React.MouseEvent) => {
        if (isEnabled) e.preventDefault();
      },
    },
  };
}
