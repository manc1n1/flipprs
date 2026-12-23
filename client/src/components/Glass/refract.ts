import { cancelFrame, frame } from 'framer-motion';

type Size = { width: number; height: number };

export type GlassLayer = {
  paint: (context: CanvasRenderingContext2D) => void | false;
  bend: (glass: Size) => { x: number; y: number };
  curve?: GlassLayer['bend'];
  blur?: number;
};

export function zoom(x: number, y = x): GlassLayer['bend'] {
  return ({ width, height }) => ({
    x: (width * (1 - 1 / x)) / 2,
    y: (height * (1 - 1 / y)) / 2,
  });
}

const RIM = 0.22;
const MAX_RIM = 14;

const pictures: HTMLCanvasElement[] = [];
const small = document.createElement('canvas');

function createPicture() {
  const picture = document.createElement('canvas');
  picture.hidden = true;
  document.body.append(picture);
  return picture;
}

export function startGlass(
  canvas: HTMLCanvasElement,
  layers: GlassLayer[],
  getStrength = () => 1,
  seeThrough = false,
) {
  const radius = parseFloat(
    getComputedStyle(canvas.parentElement!).borderTopLeftRadius,
  );
  const draw = () =>
    refract(canvas, layers, radius, Math.max(0, getStrength()), seeThrough);
  draw();
  frame.postRender(draw, true);
  return () => cancelFrame(draw);
}

function resize(canvas: HTMLCanvasElement, width: number, height: number) {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}

function soften(picture: HTMLCanvasElement, radius: number) {
  const context = picture.getContext('2d');
  const smallContext = small.getContext('2d');
  if (!context || !smallContext || radius <= 1) return;

  const { width, height } = picture;
  resize(small, Math.ceil(width / radius), Math.ceil(height / radius));
  smallContext.clearRect(0, 0, small.width, small.height);
  smallContext.imageSmoothingQuality = 'high';
  smallContext.drawImage(picture, 0, 0, small.width, small.height);

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, width, height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(small, 0, 0, width, height);
}

function refract(
  canvas: HTMLCanvasElement,
  layers: GlassLayer[],
  radius: number,
  strength: number,
  seeThrough: boolean,
) {
  const context = canvas.getContext('2d');
  const glass = canvas.parentElement;
  if (!context || !glass) return;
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

  const drawn = layers.flatMap(({ paint, bend, curve, blur = 0 }, index) => {
    const scale = strength * ratio;
    const middle = bend({ width, height });
    const edge = curve?.({ width, height }) ?? { x: 0, y: 0 };
    const cropAt = (progress: number) => {
      const amount = 1 - (1 - progress) ** 2;
      const peak = 4 * progress * (1 - progress);
      return {
        x: (middle.x * amount + edge.x * peak) * scale,
        y: (middle.y * amount + edge.y * peak) * scale,
      };
    };
    const padX = Math.ceil(Math.max(0, -middle.x, -edge.x) * scale);
    const padY = Math.ceil(Math.max(0, -middle.y, -edge.y) * scale);

    const picture = (pictures[index] ??= createPicture());
    const source = picture.getContext('2d');
    if (!source) return [];
    resize(picture, pixelWidth + padX * 2, pixelHeight + padY * 2);
    source.setTransform(1, 0, 0, 1, 0, 0);
    source.clearRect(0, 0, picture.width, picture.height);
    source.setTransform(ratio, 0, 0, ratio, padX - left, padY - top);
    if (paint(source) === false) return [];
    soften(picture, blur * strength * ratio);
    return [{ picture, cropAt, padX, padY }];
  });

  const rim = Math.min(MAX_RIM, Math.min(width, height) * RIM);
  const steps = Math.ceil(rim * ratio);
  for (let step = 0; step <= steps; step++) {
    const progress = step / steps;
    const inset = rim * progress;

    const snap = seeThrough && step > 0 ? Math.round : (value: number) => value;
    const insetX = inset * scaleX * ratio;
    const insetY = inset * scaleY * ratio;
    const x = snap(box.left * ratio - left + insetX);
    const y = snap(box.top * ratio - top + insetY);
    const right = snap(box.right * ratio - left - insetX);
    const bottom = snap(box.bottom * ratio - top - insetY);
    const corner = Math.max(0, Math.min(radius, width / 2, height / 2) - inset);

    context.save();
    context.resetTransform();
    context.beginPath();
    context.roundRect(x, y, right - x, bottom - y, {
      x: corner * scaleX * ratio,
      y: corner * scaleY * ratio,
    });
    context.clip();
    if (seeThrough) context.clearRect(0, 0, pixelWidth, pixelHeight);
    for (const { picture, cropAt, padX, padY } of drawn) {
      const crop = cropAt(progress);
      context.drawImage(
        picture,
        padX + crop.x,
        padY + crop.y,
        pixelWidth - crop.x * 2,
        pixelHeight - crop.y * 2,
        0,
        0,
        pixelWidth,
        pixelHeight,
      );
    }
    context.restore();
  }
}
