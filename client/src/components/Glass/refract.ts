import { cancelFrame, frame } from 'framer-motion';

import { DEFAULT_SHAPE, drawLens, type GlassShape, type Lens } from './lens';

export type PaintGlass = (context: CanvasRenderingContext2D) => void;

type Options = {
  getStrength?: () => number;
  seeThrough?: boolean;
  shouldDraw?: () => boolean;
  shape?: Partial<GlassShape>;
};

let picture: HTMLCanvasElement | undefined;

function createPicture() {
  const canvas = document.createElement('canvas');
  canvas.hidden = true;
  document.body.append(canvas);
  return canvas;
}

export function startGlass(
  canvas: HTMLCanvasElement,
  paint: PaintGlass,
  {
    getStrength = () => 1,
    seeThrough = false,
    shouldDraw = () => true,
    shape,
  }: Options = {},
) {
  const radius = parseFloat(
    getComputedStyle(canvas.parentElement!).borderTopLeftRadius,
  );
  const fullShape = { ...DEFAULT_SHAPE, ...shape };
  const draw = () => {
    if (!shouldDraw()) return;
    refract(
      canvas,
      paint,
      radius,
      Math.max(0, getStrength()),
      seeThrough,
      fullShape,
    );
  };
  draw();
  frame.postRender(draw, true);
  return () => cancelFrame(draw);
}

function resize(canvas: HTMLCanvasElement, width: number, height: number) {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}

function refract(
  canvas: HTMLCanvasElement,
  paint: PaintGlass,
  radius: number,
  strength: number,
  seeThrough: boolean,
  shape: GlassShape,
) {
  const context = canvas.getContext('2d');
  const glass = canvas.parentElement;
  picture ??= createPicture();
  const source = picture.getContext('2d');
  if (!context || !source || !glass) return;
  const width = glass.offsetWidth;
  const height = glass.offsetHeight;
  const box = glass.getBoundingClientRect();
  if (!width || !height || !box.width || !box.height) return;

  const ratio = window.devicePixelRatio || 1;
  const left = Math.floor(box.left * ratio);
  const top = Math.floor(box.top * ratio);
  const pixelWidth = Math.ceil(box.right * ratio) - left;
  const pixelHeight = Math.ceil(box.bottom * ratio) - top;
  const scaleX = box.width / width;
  const scaleY = box.height / height;
  resize(canvas, pixelWidth, pixelHeight);
  canvas.style.width = `${pixelWidth / ratio}px`;
  canvas.style.height = `${pixelHeight / ratio}px`;
  canvas.style.transform =
    `scale(${1 / scaleX}, ${1 / scaleY}) ` +
    `translate(${left / ratio - box.left}px, ${top / ratio - box.top}px)`;

  const marginFor = (length: number, zoom: number) =>
    Math.ceil(Math.max(0, (length / 2) * (1 / zoom - 1)));
  const marginX = marginFor(pixelWidth, shape.zoom[0]);
  const marginY = marginFor(pixelHeight, shape.zoom[1]);
  resize(picture, pixelWidth + marginX * 2, pixelHeight + marginY * 2);
  source.resetTransform();
  source.clearRect(0, 0, picture.width, picture.height);
  if (!seeThrough) {
    source.fillStyle = getComputedStyle(glass).backgroundColor;
    source.fillRect(0, 0, picture.width, picture.height);
  }
  source.setTransform(ratio, 0, 0, ratio, marginX - left, marginY - top);
  paint(source);

  context.clearRect(0, 0, pixelWidth, pixelHeight);
  const lens: Lens = {
    width: pixelWidth,
    height: pixelHeight,
    margin: [marginX, marginY],
    center: [
      ((box.left + box.right) / 2) * ratio - left,
      ((box.top + box.bottom) / 2) * ratio - top,
    ],
    scale: [scaleX * ratio, scaleY * ratio],
    size: [width, height],
    radius,
    strength,
    shape,
  };
  try {
    if (drawLens(context, picture, lens)) return;
    context.drawImage(picture, -marginX, -marginY);
  } catch {
    context.drawImage(picture, -marginX, -marginY);
    picture.remove();
    picture = undefined;
  }
}
