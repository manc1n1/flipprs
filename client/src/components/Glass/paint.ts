type Context = CanvasRenderingContext2D;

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

function shapeOf(element: Element) {
  const get = (name: string) => Number(element.getAttribute(name));
  const path = new Path2D(element.getAttribute('d') ?? '');
  if (element.tagName === 'line') {
    path.moveTo(get('x1'), get('y1'));
    path.lineTo(get('x2'), get('y2'));
  } else if (element.tagName === 'circle') {
    path.arc(get('cx'), get('cy'), get('r'), 0, Math.PI * 2);
  } else if (element.tagName === 'rect') {
    path.roundRect(get('x'), get('y'), get('width'), get('height'), get('rx'));
  }
  return path;
}

export function drawIcon(context: Context, svg: SVGSVGElement, color = '') {
  const { left, top, width, height } = svg.getBoundingClientRect();
  const parent = svg.parentElement;
  const transform = parent ? getComputedStyle(parent).transform : 'none';
  const flipped = transform !== 'none' && new DOMMatrix(transform).d < 0;
  const size = svg.viewBox.baseVal.width;
  const style = getComputedStyle(svg);
  const filled = style.fill !== 'none';

  context.save();
  context.translate(left, flipped ? top + height : top);
  context.scale(width / size, ((flipped ? -1 : 1) * height) / size);
  context.strokeStyle = filled ? style.color : color || style.color;
  context.fillStyle = style.fill;
  context.lineWidth = 2;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const child of svg.children) {
    const shape = shapeOf(child);
    if (filled) context.fill(shape);
    context.stroke(shape);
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
