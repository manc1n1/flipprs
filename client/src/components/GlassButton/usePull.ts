import { useEffect, useRef, type PointerEvent } from 'react';
import { useReducedMotion, useSpring } from 'framer-motion';

const MAX_PULL = 10;
const RESISTANCE = 80;
const MAX_STRETCH = 0.05;
const GEL = { stiffness: 420, damping: 16, mass: 0.7 };

const beyond = (value: number, min: number, max: number) =>
  value - Math.max(min, Math.min(max, value));

export function usePull() {
  const reduced = useReducedMotion();
  const x = useSpring(0, GEL);
  const y = useSpring(0, GEL);
  const scaleX = useSpring(1, GEL);
  const scaleY = useSpring(1, GEL);
  const hold = useRef<AbortController | null>(null);

  useEffect(() => () => hold.current?.abort(), []);

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (reduced || event.button !== 0 || !event.isPrimary) return;

    const { pointerId } = event;
    const button = event.currentTarget;
    const controller = new AbortController();
    const { signal } = controller;
    hold.current?.abort();
    hold.current = controller;

    const pull = (dx: number, dy: number) => {
      const distance = Math.hypot(dx, dy);
      const amount = Math.tanh(distance / RESISTANCE);
      const alongX = distance ? dx / distance : 0;
      const alongY = distance ? dy / distance : 0;
      const stretch = MAX_STRETCH * amount * (alongX ** 2 - alongY ** 2);
      x.set(alongX * amount * MAX_PULL);
      y.set(alongY * amount * MAX_PULL);
      scaleX.set(1 + stretch);
      scaleY.set(1 - stretch);
    };

    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      const box = button.getBoundingClientRect();
      const left = box.left + (box.width - button.offsetWidth) / 2 - x.get();
      const top = box.top + (box.height - button.offsetHeight) / 2 - y.get();
      pull(
        beyond(e.clientX, left, left + button.offsetWidth),
        beyond(e.clientY, top, top + button.offsetHeight),
      );
    };

    const release = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      controller.abort();
      pull(0, 0);
    };

    // Capturing the pointer would turn a release outside the button into a click,
    // so listen on the window instead.
    window.addEventListener('pointermove', move, { signal });
    window.addEventListener('pointerup', release, { signal });
    window.addEventListener('pointercancel', release, { signal });
  };

  return { onPointerDown, style: { x, y, scaleX, scaleY } };
}
