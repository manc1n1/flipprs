import { useEffect, type RefObject } from 'react';

const DRAG_THRESHOLD = 10;
const FRICTION_PER_MS = 0.998;
const MIN_GLIDE_SPEED = 0.05;

export function useScrollHandover(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const list = ref.current;
    if (!list) return;

    let last: { x: number; y: number; time: number } | null = null;
    let start = { x: 0, y: 0 };
    let isVertical: boolean | null = null;
    let isUndecided = false;
    let held = 0;
    let range = 0;
    let speed = 0;
    let position: number | null = null;
    let frame = 0;

    const isAtEnd = (direction: number) =>
      direction > 0
        ? list.scrollTop >= list.scrollHeight - list.clientHeight - 1
        : list.scrollTop <= 0;

    const isOvershooting = () =>
      list.scrollTop > range + 1 || list.scrollTop < -1;

    const scrollPage = (distance: number) => {
      const end = document.documentElement.scrollHeight - window.innerHeight;
      const from = position ?? window.scrollY;
      position = Math.max(0, Math.min(end, from + distance));
      if (position === from) return false;
      window.scrollTo({ top: position, behavior: 'instant' });
      return true;
    };

    const stopGlide = () => cancelAnimationFrame(frame);

    const glide = () => {
      let previous = performance.now();
      const step = (now: number) => {
        const elapsed = now - previous;
        previous = now;
        const moved = scrollPage(speed * elapsed);
        speed *= FRICTION_PER_MS ** elapsed;
        if ((moved || elapsed <= 0) && Math.abs(speed) > MIN_GLIDE_SPEED) {
          frame = requestAnimationFrame(step);
        }
      };
      frame = requestAnimationFrame(step);
    };

    const handleStart = (e: TouchEvent) => {
      stopGlide();
      speed = 0;
      position = null;
      isVertical = null;
      isUndecided = false;
      held = 0;
      range = list.scrollHeight - list.clientHeight;
      if (e.touches.length !== 1) {
        last = null;
        return;
      }

      const { clientX: x, clientY: y } = e.touches[0];
      start = { x, y };
      last = { x, y, time: e.timeStamp };
    };

    const handleMove = (e: TouchEvent) => {
      if (!last) return;

      const { clientX: x, clientY: y } = e.touches[0];

      if (isVertical === null) {
        const across = Math.abs(x - start.x);
        const down = Math.abs(y - start.y);
        if (Math.max(across, down) < DRAG_THRESHOLD) return;
        isVertical = down > across;
        isUndecided = isAtEnd(start.y - y);
      }

      let distance = last.y - y;
      const elapsed = e.timeStamp - last.time;
      last = { x, y, time: e.timeStamp };

      if (!isVertical || !distance) return;

      if (!isAtEnd(distance)) {
        isUndecided = false;
        speed = 0;
        position = null;
        return;
      }

      if (elapsed > 0) speed = distance / elapsed;

      if (isUndecided) {
        held += distance;
        if (!isOvershooting()) return;
        isUndecided = false;
        distance = held;
      }

      scrollPage(distance);
    };

    const handleEnd = (e: TouchEvent) => {
      const heldStill = !last || e.timeStamp - last.time > 80;
      last = null;
      if (!heldStill && !isUndecided && Math.abs(speed) > MIN_GLIDE_SPEED)
        glide();
    };

    const options = { passive: true };
    list.addEventListener('touchstart', handleStart, options);
    list.addEventListener('touchmove', handleMove, options);
    list.addEventListener('touchend', handleEnd, options);
    list.addEventListener('touchcancel', handleEnd, options);
    window.addEventListener('touchstart', stopGlide, options);

    return () => {
      stopGlide();
      list.removeEventListener('touchstart', handleStart);
      list.removeEventListener('touchmove', handleMove);
      list.removeEventListener('touchend', handleEnd);
      list.removeEventListener('touchcancel', handleEnd);
      window.removeEventListener('touchstart', stopGlide);
    };
  }, [ref]);
}
