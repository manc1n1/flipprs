import { useEffect } from 'react';

const DRAG_THRESHOLD = 10;

/**
 * While the keyboard is open, iOS Safari pans the view over the page instead of
 * scrolling it, which carries the sticky header and its search off screen.
 * Blurring the search on a vertical drag closes the keyboard, so the page
 * scrolls normally and the header stays put.
 */
export const useDismissKeyboardOnDrag = () => {
  useEffect(() => {
    let start: { x: number; y: number } | null = null;

    const handleTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      start =
        event.touches.length === 1
          ? { x: touch.clientX, y: touch.clientY }
          : null;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!start) return;

      const touch = event.touches[0];
      const deltaX = Math.abs(touch.clientX - start.x);
      const deltaY = Math.abs(touch.clientY - start.y);
      if (deltaY < DRAG_THRESHOLD || deltaY < deltaX) return;

      start = null;
      const focused = document.activeElement;
      if (
        focused instanceof HTMLInputElement &&
        focused.matches('[data-autocomplete-input]')
      ) {
        focused.blur();
      }
    };

    document.addEventListener('touchstart', handleTouchStart, {
      passive: true,
    });
    document.addEventListener('touchmove', handleTouchMove, { passive: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
    };
  }, []);
};
