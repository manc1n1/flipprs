import { useLayoutEffect, type RefObject } from 'react';

/**
 * Safari on iPhone Duo can shift sticky elements sideways to clear the camera.
 * Publishes the distance from the page as --sticky-shift on the element.
 *
 * Only writes when the shift changes: restyling a sticky element on every scroll
 * makes Safari reposition it late, so it jitters.
 */
export const useStickyShift = (ref: RefObject<HTMLElement | null>) => {
  useLayoutEffect(() => {
    const element = ref.current;
    const parent = element?.parentElement;
    if (!element || !parent) return;

    let current = 0;

    const update = () => {
      const pageLeft =
        parent.getBoundingClientRect().left +
        parseFloat(getComputedStyle(parent).paddingLeft);
      const shift = Math.round(element.getBoundingClientRect().left - pageLeft);
      if (shift === current) return;

      current = shift;
      if (shift === 0) element.style.removeProperty('--sticky-shift');
      else element.style.setProperty('--sticky-shift', `${shift}px`);
    };

    // The shift also narrows the element, so this catches it before paint.
    const observer = new ResizeObserver(update);

    update();
    observer.observe(element);
    window.addEventListener('scroll', update, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
      element.style.removeProperty('--sticky-shift');
    };
  }, [ref]);
};
