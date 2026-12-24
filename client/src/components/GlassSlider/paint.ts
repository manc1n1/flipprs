import styles from './GlassSlider.module.css';

import { drawIcon, drawText, fillBox } from '@/components/Glass/paint';

type Context = CanvasRenderingContext2D;

export const GLASS_LABEL = { 'data-glass-label': '' };
const LABELS = '[data-glass-label]';

export function fillTrack(context: Context, element: Element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  context.fillStyle = getComputedStyle(element).backgroundColor;
  fillBox(context, left, top, width, height);
}

export function paintTrack(context: Context, track: Element, glass: Element) {
  const { left, width, top, bottom } = track.getBoundingClientRect();
  const area = glass.getBoundingClientRect();
  const y = Math.min(top, area.top);
  const height = Math.max(bottom, area.bottom) - y;
  context.fillStyle = getComputedStyle(track).backgroundColor;
  fillBox(context, left, y, width, height);
}

export function paintLabels(context: Context, track: Element) {
  const magnified = track.querySelector(`.${styles.magnified}`);
  const labels = track.querySelectorAll(LABELS);
  if (!magnified) return;
  const { color } = getComputedStyle(magnified);
  for (const label of labels) drawText(context, label, color);
}

export function paintNeighbors(
  context: Context,
  neighbors: Iterable<Element>,
  glass: Element,
) {
  const area = glass.getBoundingClientRect();

  for (const track of neighbors) {
    const box = track.getBoundingClientRect();
    if (
      box.left >= area.right ||
      box.right <= area.left ||
      box.top >= area.bottom ||
      box.bottom <= area.top
    )
      continue;

    const control = track.closest('button');
    context.save();
    context.globalAlpha = control ? +getComputedStyle(control).opacity : 1;
    fillTrack(context, track);
    for (const label of track.querySelectorAll(LABELS)) {
      drawText(context, label);
    }

    const thumb = track.querySelector(`.${styles.solid}`);
    if (thumb) {
      fillTrack(context, thumb);
      context.clip();
    }
    const magnified = track.querySelector(`.${styles.magnified}`);
    for (const label of magnified?.querySelectorAll('span') ?? []) {
      drawText(context, label);
    }
    const icon = track.querySelector('svg');
    if (icon) drawIcon(context, icon);
    context.restore();
  }
}
