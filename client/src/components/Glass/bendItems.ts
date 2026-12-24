import type { MotionValue } from 'framer-motion';

import { drawIcon, drawImage, drawText } from './paint';
import { startGlass, type PaintGlass } from './refract';

const BENDING = 0.005;

type Part = HTMLElement | SVGSVGElement;

export type BendOptions = {
  getItems?: () => Iterable<Element>;
  getContents?: (item: Element) => Element[];
  keepColors?: boolean;
};

function hasOwnText(element: Element) {
  for (const node of element.childNodes) {
    if (node instanceof Text && node.data.trim()) return true;
  }
  return false;
}

function getParts(content: Element, keepColors: boolean): Part[] {
  if (!keepColors) return [...content.querySelectorAll<Part>('img, svg, span')];

  return [...content.querySelectorAll<Part>('*')].filter(
    (part) =>
      part instanceof HTMLImageElement ||
      part instanceof SVGSVGElement ||
      (part instanceof HTMLElement && hasOwnText(part)),
  );
}

function drawPart(context: CanvasRenderingContext2D, part: Part, color = '') {
  if (part instanceof HTMLImageElement) drawImage(context, part);
  else if (part instanceof SVGSVGElement) drawIcon(context, part, color);
  else drawText(context, part, color);
}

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
  {
    getItems,
    getContents = (item) => [item],
    keepColors = false,
  }: BendOptions = {},
) {
  if (window.matchMedia('(forced-colors: active)').matches) return () => {};

  const glass = canvas.parentElement!;
  const list = glass.parentElement!;
  let cut = new Set<HTMLElement | SVGElement>();
  let stop: (() => void) | null = null;
  let drawnStill = '';

  const isBending = () => bend.get() > BENDING;

  const getSelectedColor = () =>
    getComputedStyle(glass).getPropertyValue('--selected-text').trim();

  const getLift = () =>
    Number(getComputedStyle(glass).getPropertyValue('--lift') || 1);

  function getColor(
    color: string,
    plain: boolean,
    selectedColor: string,
    lift: number,
  ) {
    if (!keepColors) return selectedColor;
    if (!plain) return '';
    return `color-mix(in srgb, ${selectedColor} ${lift * 100}%, ${color})`;
  }

  function getItemsBehind(area: DOMRect) {
    return [...(getItems?.() ?? list.children)].filter((item) => {
      if (item === glass) return false;
      const box = item.getBoundingClientRect();
      return (
        box.left < area.right &&
        box.right > area.left &&
        box.top < area.bottom &&
        box.bottom > area.top
      );
    });
  }

  function getPartsBehind(area: DOMRect) {
    return getItemsBehind(area).flatMap((item) => {
      const plainColor = getComputedStyle(item).color;
      return getContents(item)
        .flatMap((content) => getParts(content, keepColors))
        .map((part) => {
          const { color, opacity } = getComputedStyle(part);
          return { part, color, opacity, plain: color === plainColor };
        });
    });
  }

  function shouldDraw() {
    if (isBending()) {
      drawnStill = '';
      return true;
    }

    const area = glass.getBoundingClientRect();
    const state = [area.left, area.top, area.width, area.height];
    const parts = getPartsBehind(area).map(({ part, color, opacity }) => {
      const { left, top } = part.getBoundingClientRect();
      return [left, top, color, opacity, part.textContent].join();
    });

    const key = [
      window.devicePixelRatio,
      getSelectedColor(),
      getLift(),
      ...state,
      ...parts,
    ].join('|');
    if (key === drawnStill) return false;
    drawnStill = key;
    return true;
  }

  const paint: PaintGlass = (context) => {
    const area = glass.getBoundingClientRect();
    const selectedColor = getSelectedColor();
    const lift = getLift();
    const behind = new Set<HTMLElement | SVGElement>();
    for (const { part, color, opacity, plain } of getPartsBehind(area)) {
      context.save();
      if (keepColors) context.globalAlpha = Number(opacity);
      drawPart(context, part, getColor(color, plain, selectedColor, lift));
      context.restore();
      behind.add(part);
    }

    const radius = parseFloat(getComputedStyle(glass).borderTopLeftRadius);
    const rx = (radius * area.width) / glass.offsetWidth;
    const ry = (radius * area.height) / glass.offsetHeight;
    for (const part of cut) if (!behind.has(part)) part.style.clipPath = '';
    for (const part of behind) cutOut(part, area, rx, ry);
    cut = behind;
  };

  function rest() {
    stop?.();
    stop = null;
    for (const part of cut) part.style.clipPath = '';
    cut.clear();
    delete glass.dataset.bending;
    delete glass.dataset.keepsColors;
  }

  function update(value: number) {
    const active = keepColors || value > BENDING;
    if (value > BENDING) glass.dataset.bending = '';
    else delete glass.dataset.bending;

    if (active && !stop) {
      if (keepColors) glass.dataset.keepsColors = '';
      stop = startGlass(canvas, paint, {
        getStrength: () => bend.get(),
        seeThrough: true,
        shouldDraw: keepColors ? shouldDraw : undefined,
      });
    } else if (!active && stop) {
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
