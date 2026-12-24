import { GLASS_PIXEL } from './lens';

type Context = CanvasRenderingContext2D;

export function fillBox(
  context: Context,
  left: number,
  top: number,
  width: number,
  height: number,
) {
  const p = GLASS_PIXEL;
  context.beginPath();
  context.rect(left + p, top, width - 2 * p, p);
  context.rect(left, top + p, width, height - 2 * p);
  context.rect(left + p, top + height - p, width - 2 * p, p);
  context.fill();
}

export function drawText(context: Context, element: Element, color = '') {
  const style = getComputedStyle(element);
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.fillStyle = color || style.color;
  context.textAlign = 'left';
  const ascent = Math.round(context.measureText('').fontBoundingBoxAscent);
  const { bottom } = element.getBoundingClientRect();
  const range = document.createRange();
  const ratio = context.getTransform().d;
  const underlined = style.textDecorationLine.includes('underline');

  for (const node of element.childNodes) {
    if (!(node instanceof Text)) continue;
    for (const { 0: word, index } of node.data.matchAll(/\S+/g)) {
      range.setStart(node, index);
      range.setEnd(node, index + word.length);
      const box = range.getBoundingClientRect();
      if (box.top + box.height / 2 > bottom) continue;
      const baseline = box.top + ascent;
      context.fillText(word, box.left, Math.round(baseline * ratio) / ratio);
    }
    if (underlined) {
      range.selectNodeContents(node);
      for (const line of range.getClientRects()) {
        const top = Math.round((line.top + ascent + 1) * ratio) / ratio;
        context.fillRect(line.left, top, line.width, 1);
      }
    }
  }
}

export function drawIcon(context: Context, svg: SVGSVGElement, color = '') {
  const { left, top, width, height } = svg.getBoundingClientRect();
  const parent = svg.parentElement!;
  const { transform, color: inherited } = getComputedStyle(parent);
  const flipped = transform !== 'none' && new DOMMatrix(transform).d < 0;
  const size = svg.viewBox.baseVal.width;
  const own = getComputedStyle(svg).color;
  const ratio = context.getTransform().d;
  const snap = (value: number) => Math.round(value * ratio) / ratio;

  context.save();
  context.translate(snap(left), snap(flipped ? top + height : top));
  context.scale(width / size, ((flipped ? -1 : 1) * height) / size);
  context.fillStyle = own === inherited ? color || own : own;
  for (const path of svg.querySelectorAll('path')) {
    context.fill(new Path2D(path.getAttribute('d')!));
  }
  context.restore();
}

export function drawImage(context: Context, image: HTMLImageElement) {
  const { naturalWidth, naturalHeight } = image;
  if (!image.complete || !naturalWidth || !naturalHeight) return;

  const { left, top, width, height } = image.getBoundingClientRect();
  const style = getComputedStyle(image);
  const scale = Math.min(1, width / naturalWidth, height / naturalHeight);
  const drawnWidth = naturalWidth * scale;
  const drawnHeight = naturalHeight * scale;

  context.save();
  context.globalAlpha = Number(style.opacity);
  context.imageSmoothingEnabled = style.imageRendering !== 'pixelated';
  context.drawImage(
    image,
    left + (width - drawnWidth) / 2,
    top + (height - drawnHeight) / 2,
    drawnWidth,
    drawnHeight,
  );
  context.restore();
}
