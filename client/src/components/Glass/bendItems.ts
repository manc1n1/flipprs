import type { MotionValue } from 'framer-motion';

import { drawIcon, drawImage, drawText } from './paint';
import { startGlass, type GlassLayer } from './refract';

const BENDING = 0.005;

function cutOut(
  element: HTMLElement | SVGElement,
  glass: DOMRect,
  rx: number,
  ry: number,
) {
  const box = element.getBoundingClientRect();
  const left = glass.left - box.left;
  const top = glass.top - box.top;
  const across = glass.width - rx * 2;
  const down = glass.height - ry * 2;
  const corner = (x: number, y: number) => `a${rx} ${ry} 0 0 1 ${x} ${y}`;
  element.style.clipPath =
    `path(evenodd, "M-99-99H${box.width + 99}V${box.height + 99}H-99Z` +
    `M${left + rx} ${top}h${across}${corner(rx, ry)}v${down}${corner(-rx, ry)}` +
    `h${-across}${corner(-rx, -ry)}v${-down}${corner(rx, -ry)}Z")`;
}

export function bendItems(
  canvas: HTMLCanvasElement,
  bend: MotionValue<number>,
) {
  const glass = canvas.parentElement!;
  const list = glass.parentElement!;
  let cut = new Set<HTMLElement | SVGElement>();
  let stop: (() => void) | null = null;

  const layer: GlassLayer = {
    paint: (context) => {
      const area = glass.getBoundingClientRect();
      const color = getComputedStyle(glass).getPropertyValue('--selected-text');
      const behind = new Set<HTMLElement | SVGElement>();

      for (const item of list.children) {
        if (item === glass) continue;
        const box = item.getBoundingClientRect();
        if (
          box.left >= area.right ||
          box.right <= area.left ||
          box.top >= area.bottom ||
          box.bottom <= area.top
        )
          continue;

        for (const part of item.querySelectorAll<HTMLElement | SVGSVGElement>(
          'img, svg, span',
        )) {
          if (part instanceof HTMLImageElement) drawImage(context, part);
          else if (part instanceof SVGSVGElement)
            drawIcon(context, part, color);
          else drawText(context, part, color);
          behind.add(part);
        }
      }

      const radius = parseFloat(getComputedStyle(glass).borderTopLeftRadius);
      const rx = (radius * area.width) / glass.offsetWidth;
      const ry = (radius * area.height) / glass.offsetHeight;
      for (const part of cut) if (!behind.has(part)) part.style.clipPath = '';
      for (const part of behind) cutOut(part, area, rx, ry);
      cut = behind;
    },
    bend: () => ({ x: 0, y: 0 }),
    curve: ({ width, height }) => {
      const distance = Math.min(width, height) * -0.05;
      return { x: distance, y: distance };
    },
  };

  function rest() {
    stop?.();
    stop = null;
    for (const part of cut) part.style.clipPath = '';
    cut.clear();
    delete glass.dataset.bending;
  }

  function update(value: number) {
    if (value > BENDING && !stop) {
      glass.dataset.bending = '';
      stop = startGlass(canvas, [layer], () => bend.get(), true);
    } else if (value <= BENDING && stop) {
      rest();
    }
  }

  update(bend.get());
  const unsubscribe = bend.on('change', update);
  return () => {
    unsubscribe();
    rest();
  };
}
