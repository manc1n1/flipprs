type Options = {
  pointer: { x: number; y: number };
  crosshair: number;
  plot: { width: number; height: number };
  chartWidth: number;
  size: { width: number; height: number };
  side: Side | null;
  touch: boolean;
};

export type Side = 'left' | 'right';

const EDGE = 8;
const MOUSE_GAP = 12;
const FINGER_GAP = 28;
const CROSSHAIR_GAP = 10;
/** How far to reach into the page's side margins, which are at least 12px. */
export const OVERHANG = 8;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export function placeTooltip({
  pointer,
  crosshair,
  plot,
  chartWidth,
  size,
  side,
  touch,
}: Options) {
  const gap = touch ? FINGER_GAP : MOUSE_GAP;

  const tight = plot.width / 2 < size.width + CROSSHAIR_GAP + EDGE;
  const start = tight ? -OVERHANG : EDGE;
  const end = tight ? chartWidth + OVERHANG : plot.width - EDGE;

  const nearestRight = Math.max(crosshair, pointer.x) + CROSSHAIR_GAP;
  const nearestLeft =
    Math.min(crosshair, pointer.x) - CROSSHAIR_GAP - size.width;
  const spare = {
    left: nearestLeft - start,
    right: end - size.width - nearestRight,
  };

  let next = side ?? 'right';
  const other = next === 'right' ? 'left' : 'right';
  if (spare[next] < 0 && spare[other] > spare[next]) next = other;

  const left =
    next === 'right'
      ? Math.max(nearestRight, Math.min(pointer.x + gap, end - size.width))
      : Math.min(nearestLeft, Math.max(pointer.x - gap - size.width, start));
  const top = touch ? pointer.y - gap - size.height : pointer.y + gap;

  return {
    side: next,
    left: Math.round(clamp(left, start, Math.max(start, end - size.width))),
    top: Math.round(
      clamp(top, EDGE, Math.max(EDGE, plot.height - size.height - EDGE)),
    ),
  };
}
