import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import {
  cancelFrame,
  frame,
  useReducedMotion,
  type FrameData,
} from 'framer-motion';

import {
  drawOutline,
  isMelting,
  newSeam,
  updateSeam,
  type Pill,
  type Seam,
} from './melt';

const SETTLED_FRAMES = 10;
const BLEED = 40;
const COLOR_RUN = 2.5;

export function useMelt(meltOn?: string) {
  const reduced = useReducedMotion();
  const group = useRef<HTMLDivElement>(null);
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => () => stop.current?.(), []);

  const start = useCallback(
    (isHeld: boolean) => {
      const root = group.current;
      if (reduced || !root) return;
      stop.current?.();

      const buttons = [
        ...root.querySelectorAll<HTMLElement>('[data-glass-button]'),
      ];
      if (getComputedStyle(root).flexDirection === 'row-reverse')
        buttons.reverse();
      if (buttons.length < 2) return;

      const outline = root.querySelector('[data-melt="outline"]')!;
      const outside = root.querySelector('[data-melt="outside"]')!;
      const tint = root.querySelector('[data-melt="tint"]')!;
      const seams: Seam[] = buttons.slice(1).map(newSeam);
      const listening = new AbortController();
      let held = isHeld;
      let still = 0;
      let before = '';

      const measure = (origin: DOMRect) =>
        buttons.map((button): Pill => {
          const box = button.getBoundingClientRect();
          const radius = button.offsetHeight / 2;
          return {
            left: box.left - origin.left,
            top: box.top - origin.top,
            width: box.width,
            height: box.height,
            rx: (radius * box.width) / button.offsetWidth,
            ry: (radius * box.height) / button.offsetHeight,
          };
        });

      const paintTint = (pills: Pill[], width: number) => {
        const colors = buttons.map(
          (button) =>
            getComputedStyle(button.querySelector('[data-glass-surface]')!)
              .backgroundColor,
        );
        const stops = seams.flatMap((seam, i) => {
          const end = pills[i].left + pills[i].width;
          const middle = (end + pills[i + 1].left) / 2;
          const center = pills[i].left + pills[i].width / 2;
          const run = seam.joined
            ? Math.min(seam.neck * COLOR_RUN, Math.max(0, middle - center))
            : 0;
          return [
            [middle - run, colors[i]],
            [middle + run, colors[i + 1]],
          ] as const;
        });
        tint.setAttribute('x2', String(width));
        stops.forEach(([x, color], i) => {
          const element = tint.children[i] as SVGStopElement | undefined;
          element?.setAttribute('offset', String(x / width));
          if (element) element.style.stopColor = color;
        });
      };

      const draw = ({ delta }: FrameData) => {
        const origin = root.getBoundingClientRect();
        const pills = measure(origin);
        seams.forEach((seam, i) =>
          updateSeam(seam, pills[i], pills[i + 1], delta),
        );

        if (seams.some(isMelting)) {
          const path = drawOutline(pills, seams);
          const { width, height } = origin;
          outline.setAttribute('d', path);
          outside.setAttribute(
            'd',
            `M${-BLEED} ${-BLEED}H${width + BLEED}V${height + BLEED}H${-BLEED}Z${path}`,
          );
          paintTint(pills, width);
          root.dataset.melting = '';
          still = 0;
          return;
        }

        delete root.dataset.melting;
        const now = JSON.stringify(pills);
        still = now === before ? still + 1 : 0;
        before = now;
        if (!held && still > SETTLED_FRAMES) stop.current?.();
      };

      const release = () => {
        held = false;
      };
      const { signal } = listening;
      window.addEventListener('pointerup', release, { signal });
      window.addEventListener('pointercancel', release, { signal });
      frame.postRender(draw, true);

      stop.current = () => {
        cancelFrame(draw);
        listening.abort();
        delete root.dataset.melting;
        stop.current = null;
      };
    },
    [reduced],
  );

  const previous = useRef(meltOn);
  useLayoutEffect(() => {
    if (previous.current === meltOn) return;
    previous.current = meltOn;
    start(false);
  }, [meltOn, start]);

  return { ref: group, onPointerDown: () => start(true) };
}
