import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type PointerEvent,
  type RefObject,
} from 'react';
import {
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  type MotionValue,
} from 'framer-motion';

type Options = {
  index: number;
  count: number;
  size: number;
  disabled?: boolean;
  track: RefObject<HTMLElement | null>;
  onSlide: (index: number) => void;
  onTap?: (index: number) => void;
};

type Gesture = {
  id: number;
  startX: number;
  startPosition: number;
  step: number;
  tapIndex: number;
  sliding: boolean;
};

export type GlassSliderMotion = {
  position: MotionValue<number>;
  lift: MotionValue<number>;
};

const DRAG_THRESHOLD = 4;
const SETTLE_DISTANCE = 0.06;
const MAX_OVERSHOOT = 6;

export function useGlassSlider<T extends HTMLElement>({
  index,
  count,
  size,
  disabled = false,
  track,
  onSlide,
  onTap,
}: Options) {
  const reduced = useReducedMotion();
  const target = useRef<T>(null);
  const gesture = useRef<Gesture | null>(null);
  const goal = useMotionValue(index);
  const sprung = useSpring(goal, { stiffness: 900, damping: 52, mass: 0.85 });
  const position = reduced ? goal : sprung;
  const lift = useSpring(0, { stiffness: 540, damping: 29, mass: 0.75 });

  const clamp = (value: number) => Math.max(0, Math.min(count - 1, value));

  const moveTo = useCallback(
    (next: number) => {
      goal.set(next);
      const settled = Math.abs(position.get() - next) < SETTLE_DISTANCE;
      lift.set(settled || reduced ? 0 : 1);
    },
    [goal, position, lift, reduced],
  );

  useMotionValueEvent(position, 'change', (value) => {
    if (gesture.current) return;
    if (Math.abs(value - goal.get()) < SETTLE_DISTANCE) lift.set(0);
  });

  useLayoutEffect(() => {
    if (!gesture.current && goal.get() !== index) moveTo(index);
  }, [index, goal, moveTo]);

  useEffect(() => {
    const element = target.current;
    if (!element) return;
    function block(event: TouchEvent) {
      if (gesture.current?.sliding && event.cancelable) event.preventDefault();
    }
    element.addEventListener('touchmove', block, { passive: false });
    return () => element.removeEventListener('touchmove', block);
  }, []);

  function onPointerDown(event: PointerEvent<T>) {
    if (disabled || !event.isPrimary || event.button !== 0 || gesture.current)
      return;
    if (!track.current) return;

    const { left, width } = track.current.getBoundingClientRect();
    const padding = parseFloat(getComputedStyle(track.current).paddingLeft);
    const content = width - padding * 2;
    const step = (content * (1 - size)) / (count - 1);
    const firstCenter = left + padding + (content * size) / 2;
    const pressed = (event.clientX - firstCenter) / step;
    const tapIndex = Math.round(clamp(pressed));
    const lens = position.get();
    const onLens = Math.abs(pressed - lens) * step <= (content * size) / 2;

    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = {
      id: event.pointerId,
      startX: event.clientX,
      startPosition: onLens ? lens : clamp(pressed),
      step,
      tapIndex,
      sliding: false,
    };
    if (!reduced) lift.set(1);
  }

  function onPointerMove(event: PointerEvent<T>) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    const delta = event.clientX - drag.startX;
    if (!drag.sliding && Math.abs(delta) < DRAG_THRESHOLD) return;

    drag.sliding = true;
    const dragged = drag.startPosition + delta / drag.step;
    const inside = clamp(dragged);
    const past = (dragged - inside) * drag.step;
    goal.set(inside + (Math.tanh(past / 40) * MAX_OVERSHOOT) / drag.step);
  }

  function onPointerCancel(event: PointerEvent<T>) {
    if (gesture.current?.id !== event.pointerId) return;
    gesture.current = null;
    moveTo(index);
  }

  function onPointerUp(event: PointerEvent<T>) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    gesture.current = null;

    if (drag.sliding && !disabled) {
      const next = Math.round(clamp(goal.get()));
      moveTo(next);
      onSlide(next);
      return;
    }

    moveTo(index);
    if (disabled) return;
    const { top, bottom } = event.currentTarget.getBoundingClientRect();
    if (event.clientY >= top && event.clientY <= bottom) onTap?.(drag.tapIndex);
  }

  return {
    target,
    motion: { position, lift } satisfies GlassSliderMotion,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onLostPointerCapture: onPointerCancel,
    },
  };
}
