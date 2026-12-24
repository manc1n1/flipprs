import { cancelFrame, frame } from 'framer-motion';

import { GLASS_PIXEL } from './lens';
import {
  fillBlocks,
  findSeams,
  paintBlocks,
  placeGlints,
  traceBlocks,
  type Box,
  type Color,
  type Look,
} from './melt';

const SETTLED_FRAMES = 10;

function parseColor(color: string): Color {
  const [red = 0, green = 0, blue = 0, alpha = 1] = (
    color.match(/[\d.]+(e-?\d+)?/g) ?? []
  ).map(Number);
  const scale = color.startsWith('color(') ? 255 : 1;
  return [red * scale, green * scale, blue * scale, alpha];
}

function getLook(pane: HTMLElement): Look {
  const colorOf = (part: string) =>
    parseColor(
      getComputedStyle(pane.querySelector(`[data-glass-${part}]`)!)
        .backgroundColor,
    );
  return {
    tint: colorOf('surface'),
    rim: colorOf('rim'),
    edge: Number(
      getComputedStyle(pane).getPropertyValue('--glass-edge-alpha') || 0,
    ),
    hasStartGlint: pane.dataset.glints !== 'end',
  };
}

export type Melting = {
  wake: (isHeld: boolean) => void;
  stop: () => void;
};

export function startMelting(root: HTMLElement, onStop: () => void): Melting {
  const find = <T extends HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-melt="${name}"]`)!;
  const shape = find('shape');
  const frost = find('frost');
  const glints = find('glints');
  const canvas = find<HTMLCanvasElement>('blocks');

  const listening = new AbortController();
  let melted: HTMLElement[] = [];
  let offset: [number, number] | null = null;
  let held = false;
  let still = 0;
  let before = '';

  const setMelted = (panes: HTMLElement[]) => {
    for (const pane of melted)
      if (!panes.includes(pane)) delete pane.dataset.melted;
    for (const pane of panes) pane.dataset.melted = '';
    melted = panes;
    if (panes.length) root.dataset.melting = '';
    else delete root.dataset.melting;
  };

  const getOffset = (areas: DOMRect[], origin: DOMRect): [number, number] => {
    const widest = areas.reduce((a, b) => (b.width > a.width ? b : a));
    return [
      (widest.left - origin.left) % GLASS_PIXEL,
      (widest.top - origin.top) % GLASS_PIXEL,
    ];
  };

  const draw = () => {
    const all = [...root.querySelectorAll<HTMLElement>('[data-melts]')];
    const areas = all.map((pane) => pane.getBoundingClientRect());
    if (!areas.length) return stop();

    const origin = root.getBoundingClientRect();
    offset ??= getOffset(areas, origin);
    const [offsetX, offsetY] = offset;
    const everyBox = areas.map(
      ({ left, top, width, height }): Box => ({
        left: left - origin.left - offsetX,
        top: top - origin.top - offsetY,
        width,
        height,
      }),
    );

    const near = new Set(findSeams(everyBox).flatMap(({ a, b }) => [a, b]));
    const panes = all.filter((_, i) => near.has(i));
    const now = JSON.stringify(everyBox);
    still = now === before ? still + 1 : 0;
    before = now;
    if (!held && still > SETTLED_FRAMES) return stop();
    if (!panes.length) return setMelted([]);

    const boxes = everyBox.filter((_, i) => near.has(i));
    const seams = findSeams(boxes);
    const looks = panes.map(getLook);
    const blocks = fillBlocks(boxes);

    shape.style.left = `${blocks.left * GLASS_PIXEL + offsetX}px`;
    shape.style.top = `${blocks.top * GLASS_PIXEL + offsetY}px`;
    shape.style.width = `${blocks.columns * GLASS_PIXEL}px`;
    shape.style.height = `${blocks.rows * GLASS_PIXEL}px`;

    canvas.width = blocks.columns;
    canvas.height = blocks.rows;
    canvas
      .getContext('2d')
      ?.putImageData(paintBlocks(blocks, boxes, looks, seams), 0, 0);

    glints.style.background = placeGlints(blocks, boxes, looks, seams)
      .map(([x, y]) => `var(--glass-streak) ${x}px ${y}px no-repeat`)
      .join(', ');

    frost.hidden = !panes.some((pane) => 'frosted' in pane.dataset);
    if (!frost.hidden) frost.style.clipPath = `path("${traceBlocks(blocks)}")`;

    setMelted(panes);
  };

  function stop() {
    cancelFrame(draw);
    listening.abort();
    setMelted([]);
    onStop();
  }

  const release = () => {
    held = false;
  };
  const { signal } = listening;
  window.addEventListener('pointerup', release, { signal });
  window.addEventListener('pointercancel', release, { signal });
  frame.postRender(draw, true);

  return {
    wake: (isHeld) => {
      held ||= isHeld;
      still = 0;
      /* Draw right away so panes never show stacked before they melt. */
      draw();
    },
    stop,
  };
}
