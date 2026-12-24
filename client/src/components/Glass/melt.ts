import { GLASS_PIXEL } from './lens';

export type Box = { left: number; top: number; width: number; height: number };

/* Red, green and blue from 0 to 255, then alpha from 0 to 1. */
export type Color = [number, number, number, number];

export type Look = {
  tint: Color;
  rim: Color;
  edge: number;
  hasStartGlint: boolean;
};

/* Two panes near enough to melt. They are joined once closeness is above 0. */
export type Seam = { a: number; b: number; closeness: number };

/* Which pane each block belongs to, counting from 1, with 0 for none. Rows and
   columns include an empty block on every side. */
type Blocks = {
  left: number;
  top: number;
  columns: number;
  rows: number;
  owners: Uint8Array;
};

/* How close two boxes get, in CSS pixels, before they reach out and join. */
const REACH = 9;
const JOIN = 7;
const BLEND = JOIN * 2;

/* Rounds off exactly one block at each corner. */
const CORNER = GLASS_PIXEL * 2;

/* How far the colors of two joined panes run into each other. */
const COLOR_RUN = 36;

const GLINT_INSET = GLASS_PIXEL * 2;
const GLINT_SIZE = GLASS_PIXEL * 6;

const toBlock = (value: number) => Math.round(value / GLASS_PIXEL);

function getGap(a: Box, b: Box) {
  const x = Math.max(b.left - a.left - a.width, a.left - b.left - b.width, 0);
  const y = Math.max(b.top - a.top - a.height, a.top - b.top - b.height, 0);
  return Math.hypot(x, y);
}

export function findSeams(boxes: Box[]) {
  const seams: Seam[] = [];
  for (let a = 0; a < boxes.length; a++) {
    for (let b = a + 1; b < boxes.length; b++) {
      const gap = getGap(boxes[a], boxes[b]);
      if (gap >= REACH) continue;
      seams.push({ a, b, closeness: Math.max(0, (JOIN - gap) / JOIN) });
    }
  }
  return seams;
}

function distanceTo({ left, top, width, height }: Box, x: number, y: number) {
  const dx = Math.abs(x - left - width / 2) - width / 2 + CORNER;
  const dy = Math.abs(y - top - height / 2) - height / 2 + CORNER;
  if (dx <= 0 || dy <= 0) return Math.max(dx, dy) - CORNER;
  return Math.sqrt(dx * dx + dy * dy) - CORNER;
}

function blend(a: number, b: number) {
  const near = Math.max(BLEND - Math.abs(a - b), 0) / BLEND;
  return Math.min(a, b) - (near * near * BLEND) / 4;
}

const middleOf = (block: number) => (block + 0.5) * GLASS_PIXEL;

/* Fills the blocks covered by the melted boxes, staying within their bounds since
   blending swells them where they overlap. */
export function fillBlocks(boxes: Box[]): Blocks {
  const left = toBlock(Math.min(...boxes.map((b) => b.left))) - 1;
  const top = toBlock(Math.min(...boxes.map((b) => b.top))) - 1;
  const right = toBlock(Math.max(...boxes.map((b) => b.left + b.width)));
  const bottom = toBlock(Math.max(...boxes.map((b) => b.top + b.height)));
  const columns = right - left + 1;
  const rows = bottom - top + 1;
  const owners = new Uint8Array(columns * rows);

  for (let row = 1; row < rows - 1; row++) {
    for (let column = 1; column < columns - 1; column++) {
      const x = middleOf(left + column);
      const y = middleOf(top + row);
      let melted = Infinity;
      let nearest = Infinity;
      let owner = 0;
      for (let i = 0; i < boxes.length; i++) {
        const distance = distanceTo(boxes[i], x, y);
        melted = i ? blend(melted, distance) : distance;
        if (distance >= nearest) continue;
        nearest = distance;
        owner = i + 1;
      }
      if (melted < 0) owners[row * columns + column] = owner;
    }
  }
  return { left, top, columns, rows, owners };
}

/* Draws the same edge, tint and rim as a resting pane, one pixel per block. */
export function paintBlocks(
  { left, top, columns, rows, owners }: Blocks,
  boxes: Box[],
  looks: Look[],
  seams: Seam[],
) {
  const image = new ImageData(columns, rows);
  const { data } = image;
  const around = [-1, 1].flatMap((side) => [
    side,
    side * columns,
    side * columns - 1,
    side * columns + 1,
  ]);
  const neighbors = boxes.map((_, i) =>
    seams
      .filter(({ a, b, closeness }) => closeness > 0 && (a === i || b === i))
      .map(({ a, b, closeness }) => ({
        index: a === i ? b : a,
        run: closeness * COLOR_RUN,
      })),
  );

  const mixed = new Float64Array(8);
  const add = ({ tint, rim }: Look, weight: number) => {
    for (let i = 0; i < 3; i++) {
      mixed[i] += tint[i] * tint[3] * weight;
      mixed[i + 4] += rim[i] * rim[3] * weight;
    }
    mixed[3] += tint[3] * weight;
    mixed[7] += rim[3] * weight;
  };

  for (let block = 0; block < owners.length; block++) {
    if (!owners[block]) continue;
    const owner = owners[block] - 1;

    let isRim = false;
    for (const step of around) {
      if (owners[block + step]) continue;
      isRim = true;
      data[(block + step) * 4 + 3] = looks[owner].edge * 255;
    }

    mixed.fill(0);
    add(looks[owner], 1);
    let total = 1;
    if (neighbors[owner].length) {
      const x = middleOf(left + (block % columns));
      const y = middleOf(top + Math.floor(block / columns));
      const own = distanceTo(boxes[owner], x, y);
      for (const { index, run } of neighbors[owner]) {
        const weight = 1 - (distanceTo(boxes[index], x, y) - own) / run;
        if (weight <= 0) continue;
        add(looks[index], weight);
        total += weight;
      }
    }

    const showing = isRim ? 1 - mixed[7] / total : 1;
    const alpha = (mixed[3] * showing + (isRim ? mixed[7] : 0)) / total;
    for (let i = 0; i < 3; i++) {
      const color = (mixed[i] * showing + (isRim ? mixed[i + 4] : 0)) / total;
      data[block * 4 + i] = alpha ? color / alpha : 0;
    }
    data[block * 4 + 3] = alpha * 255;
  }
  return image;
}

/* Traces around the blocks as an SVG path, measured from their top left. */
export function traceBlocks({ columns, owners }: Blocks) {
  /* Clockwise sides that have no neighbor, keyed by the corner they start at. A
     corner shares its number with the block to its lower right. */
  const sides = new Map<number, number[]>();
  const addSide = (from: number, to: number) => {
    const others = sides.get(from);
    if (others) others.push(to);
    else sides.set(from, [to]);
  };
  for (let block = 0; block < owners.length; block++) {
    if (!owners[block]) continue;
    const below = block + columns;
    if (!owners[block - columns]) addSide(block, block + 1);
    if (!owners[block + 1]) addSide(block + 1, below + 1);
    if (!owners[below]) addSide(below + 1, below);
    if (!owners[block - 1]) addSide(below, block);
  }

  const place = (corner: number) => {
    const x = corner % columns;
    const y = Math.floor(corner / columns);
    return `${x * GLASS_PIXEL} ${y * GLASS_PIXEL}`;
  };
  let path = '';
  for (const start of sides.keys()) {
    let from = start;
    let next = sides.get(start)?.pop();
    if (next === undefined) continue;
    let direction = next - from;
    path += `M${place(start)}`;
    while (next !== undefined) {
      if (next - from !== direction) path += `L${place(from)}`;
      direction = next - from;
      from = next;
      next = from === start ? undefined : sides.get(from)?.pop();
    }
    path += 'Z';
  }
  return path;
}

/* Whether a comes before b, reading along the direction that parts them most. */
function isBefore(a: Box, b: Box) {
  const x = b.left + b.width / 2 - a.left - a.width / 2;
  const y = b.top + b.height / 2 - a.top - a.height / 2;
  const apartX = Math.abs(x) - (a.width + b.width) / 2;
  const apartY = Math.abs(y) - (a.height + b.height) / 2;
  return apartX > apartY ? x >= 0 : y >= 0;
}

/* Places the glints on the corners that are still corners, leaving out the ones
   where a pane has run into the next. */
export function placeGlints(
  { left, top }: Blocks,
  boxes: Box[],
  looks: Look[],
  seams: Seam[],
) {
  const starts = looks.map((look) => look.hasStartGlint);
  const ends = looks.map(() => true);
  for (const { a, b, closeness } of seams) {
    if (!closeness) continue;
    const [first, second] = isBefore(boxes[a], boxes[b]) ? [a, b] : [b, a];
    ends[first] = false;
    starts[second] = false;
  }

  const place = (x: number, y: number, offset: number): [number, number] => [
    (toBlock(x) - left) * GLASS_PIXEL + offset,
    (toBlock(y) - top) * GLASS_PIXEL + offset,
  ];
  return boxes.flatMap((box, i) => [
    ...(starts[i] ? [place(box.left, box.top, GLINT_INSET)] : []),
    ...(ends[i]
      ? [
          place(
            box.left + box.width,
            box.top + box.height,
            -GLINT_INSET - GLINT_SIZE,
          ),
        ]
      : []),
  ]);
}
