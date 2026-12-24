export type Pill = {
  left: number;
  top: number;
  width: number;
  height: number;
  rx: number;
  ry: number;
};

export type Seam = { joined: boolean; neck: number; lean: number };

type Point = [number, number];

const REACH = 6;
const JOIN = 3;
const RELEASE = 7;
const EASE_MS = 45;

const ATTACH = Math.PI / 4;
const ATTACH_WIDER = Math.PI / 9;
const MERGE_START = 4;

export const newSeam = (): Seam => ({ joined: false, neck: 0, lean: 0 });

export const isMelting = ({ joined, lean }: Seam) => joined || lean > 0.05;

const clamp = (value: number) => Math.max(0, Math.min(1, value));

const capCenter = (pill: Pill, side: 'left' | 'right'): Point => [
  side === 'left' ? pill.left + pill.rx : pill.left + pill.width - pill.rx,
  pill.top + pill.height / 2,
];

function between(a: Pill, b: Pill) {
  const from = capCenter(a, 'right');
  const to = capCenter(b, 'left');
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const gap = Math.hypot(dx, dy) - (a.rx + a.ry + b.rx + b.ry) / 2;
  return { from, to, gap, angle: Math.atan2(dy, dx) };
}

function mergeOf(a: Pill, b: Pill, gap: number) {
  const most = Math.min(a.ry, b.ry);
  return clamp((-MERGE_START - gap) / (most - MERGE_START));
}

export function updateSeam(seam: Seam, a: Pill, b: Pill, elapsed: number) {
  const { gap } = between(a, b);
  const ease = 1 - Math.exp(-elapsed / EASE_MS);

  if (seam.joined && gap > RELEASE) {
    seam.joined = false;
    seam.lean = gap / 2;
  } else if (!seam.joined && gap < JOIN) {
    seam.joined = true;
    seam.neck = 0;
  }

  if (seam.joined) {
    const closeness = clamp((RELEASE - gap) / (RELEASE + 4));
    const merge = mergeOf(a, b, gap);
    const neck = Math.min(a.ry, b.ry) * (0.08 + 0.62 * closeness + 0.3 * merge);
    const radius = Math.min(a.ry, b.ry);
    const apart = Math.max(0, radius + gap / 2);
    const overlap = Math.sqrt(Math.max(0, radius ** 2 - apart ** 2));
    seam.neck = Math.max(overlap, seam.neck + (neck - seam.neck) * ease);
  } else {
    const lean = (clamp((REACH - gap) / (REACH - JOIN)) * JOIN) / 2;
    seam.lean += (lean - seam.lean) * ease;
  }
}

const at = ([x, y]: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`;

const move = ([x, y]: Point, [dx, dy]: Point, by: number): Point => [
  x + dx * by,
  y + dy * by,
];

const curve = (from: Point, to: Point, end: Point) =>
  `C${at(from)} ${at(to)} ${at(end)}`;

function onCap(pill: Pill, center: Point, angle: number) {
  const point: Point = [
    center[0] + pill.rx * Math.cos(angle),
    center[1] + pill.ry * Math.sin(angle),
  ];
  const along: Point = [-pill.rx * Math.sin(angle), pill.ry * Math.cos(angle)];
  return { point, along };
}

const arcTo = (pill: Pill, point: Point) =>
  `A${pill.rx.toFixed(2)} ${pill.ry.toFixed(2)} 0 0 1 ${at(point)}`;

function drawEnd(
  pill: Pill,
  side: 'left' | 'right',
  angle: number,
  lean: number,
) {
  const center = capCenter(pill, side);
  const facing = side === 'left' ? angle + Math.PI : angle;
  const end = onCap(pill, center, side === 'left' ? -Math.PI / 2 : Math.PI / 2);
  const start = onCap(pill, center, facing - ATTACH);
  const stop = onCap(pill, center, facing + ATTACH);
  const middle = onCap(pill, center, facing);
  const tip = move(middle.point, [Math.cos(facing), Math.sin(facing)], lean);
  const handle = (4 / 3) * Math.tan(ATTACH / 4);
  return (
    arcTo(pill, start.point) +
    curve(
      move(start.point, start.along, handle),
      move(tip, middle.along, -handle),
      tip,
    ) +
    curve(
      move(tip, middle.along, handle),
      move(stop.point, stop.along, -handle),
      stop.point,
    ) +
    arcTo(pill, end.point)
  );
}

function drawBridge(a: Pill, b: Pill, neck: number, edge: 'top' | 'bottom') {
  const { from, to, angle, gap } = between(a, b);
  const isTop = edge === 'top';
  const wider = clamp(neck / (Math.min(a.ry, b.ry) * 0.7)) * ATTACH_WIDER;
  const most = Math.PI / 2 - Math.abs(angle) - 0.03;
  const attach = Math.min(ATTACH + wider + mergeOf(a, b, gap) * Math.PI, most);
  const onA = onCap(a, from, isTop ? angle - attach : angle + attach);
  const onB = onCap(b, to, angle + Math.PI + (isTop ? attach : -attach));
  const [start, stop, first, last] = isTop
    ? [onA, onB, a, b]
    : [onB, onA, b, a];

  const sign = isTop ? 1 : -1;
  const ahead: Point = [Math.cos(angle) * sign, Math.sin(angle) * sign];
  const aSide = onCap(a, from, angle).point;
  const bSide = onCap(b, to, angle + Math.PI).point;
  const middle: Point = [
    (aSide[0] + bSide[0]) / 2 + ahead[1] * neck,
    (aSide[1] + bSide[1]) / 2 - ahead[0] * neck,
  ];
  const reach = (point: Point) =>
    Math.hypot(point[0] - middle[0], point[1] - middle[1]) * 0.42;
  const end: Point = isTop ? [to[0], b.top] : [from[0], a.top + a.height];

  return (
    arcTo(first, start.point) +
    curve(
      move(start.point, start.along, reach(start.point) / first.ry),
      move(middle, ahead, -reach(start.point)),
      middle,
    ) +
    curve(
      move(middle, ahead, reach(stop.point)),
      move(stop.point, stop.along, -reach(stop.point) / last.ry),
      stop.point,
    ) +
    arcTo(last, end)
  );
}

export function drawOutline(pills: Pill[], seams: Seam[]) {
  const angleAfter = (index: number) =>
    pills[index + 1] && pills[index]
      ? between(pills[index], pills[index + 1]).angle
      : 0;
  let path = '';

  for (let first = 0; first < pills.length; first++) {
    let last = first;
    while (seams[last]?.joined) last++;

    path += `M${at([capCenter(pills[first], 'left')[0], pills[first].top])}`;
    for (let i = first; i <= last; i++) {
      path += `L${at([capCenter(pills[i], 'right')[0], pills[i].top])}`;
      if (i < last)
        path += drawBridge(pills[i], pills[i + 1], seams[i].neck, 'top');
    }
    path += drawEnd(
      pills[last],
      'right',
      angleAfter(last),
      seams[last]?.lean ?? 0,
    );
    for (let i = last; i >= first; i--) {
      const { top, height } = pills[i];
      path += `L${at([capCenter(pills[i], 'left')[0], top + height])}`;
      if (i > first)
        path += drawBridge(pills[i - 1], pills[i], seams[i - 1].neck, 'bottom');
    }
    path += `${drawEnd(
      pills[first],
      'left',
      angleAfter(first - 1),
      seams[first - 1]?.lean ?? 0,
    )}Z`;
    first = last;
  }
  return path;
}
