export const wrap = (n: number, count: number) => ((n % count) + count) % count;

export function layout(width: number) {
  const maxCard = 420;
  const card = Math.min(width * 0.78, maxCard);
  const base = card * (9 / 16);
  // Keep the centered card flat. Restore the full curve when there is
  // at least half a full-size card of space on each side.
  const edge = Math.min(width / 4, (width - card) / 2);
  const bend = 0.95 * Math.min(1, (2 * edge) / maxCard) ** 1.5;
  return {
    width,
    height: Math.round(base * (1.05 + bend)),
    edge,
    bend,
    card,
    base,
    pitch: card + Math.min(18, width * 0.032),
  };
}
export type Layout = ReturnType<typeof layout>;

// The paint pass and pointer hit test share this curve.
export function heightAt(x: number, { width, base, edge, bend }: Layout) {
  const distance = Math.min(x, width - x);
  if (distance >= edge) return base;
  const t = 1 - distance / edge;
  return base * (1 + bend * t * t * (1.8 - 0.8 * t));
}

export function createRibbon(
  canvas: HTMLCanvasElement,
  urls: string[],
  onSettled: (index: number) => void,
) {
  const output = canvas.getContext('2d')!;
  const strip = document.createElement('canvas');
  const flat = strip.getContext('2d')!;
  let dirty = true;
  let previous = NaN;
  const pending = new Set(urls.keys());
  const images = urls.map((url, index) => {
    const image = new Image();
    const finish = () => {
      pending.delete(index);
      dirty = true;
      onSettled(index);
    };
    image.onload = finish;
    image.onerror = finish;
    image.src = url;
    return image;
  });
  // Keep headlines accessible even if the image host stops responding.
  const timeout = window.setTimeout(() => {
    if (!pending.size) return;
    for (const index of pending) onSettled(index);
    pending.clear();
    dirty = true;
  }, 10000);
  let lastLayout: Layout | undefined;
  let ratio = 1;
  function draw(position: number, size: Layout) {
    if (lastLayout !== size) {
      lastLayout = size;
      ratio = Math.min(devicePixelRatio, 2);
      canvas.width = strip.width = Math.round(size.width * ratio);
      canvas.height = Math.round(size.height * ratio);
      strip.height = Math.round(
        size.base * Math.min(1.6, 1 + size.bend) * ratio,
      );
      dirty = true;
    }
    if (!dirty && previous === position) return;
    previous = position;
    dirty = false;
    const w = size.card * ratio;
    const h = strip.height;
    const mid = canvas.width / 2;
    flat.clearRect(0, 0, strip.width, h);
    const shade = flat.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, '#07121a08');
    shade.addColorStop(0.34, '#07121a10');
    shade.addColorStop(0.72, '#07121abc');
    shade.addColorStop(1, '#040a11f7');
    const radius = Math.ceil(size.width / size.pitch / 2) + 1;
    for (let i = Math.floor(position) - radius; i <= position + radius; i++) {
      const left = mid + (i - position) * size.pitch * ratio - w / 2;
      if (left >= strip.width || left + w <= 0) continue;
      const index = wrap(i, images.length);
      if (pending.has(index)) continue;
      const item = images[index];
      flat.fillStyle = '#344553';
      flat.fillRect(left, 0, w, h);
      if (item.naturalWidth) {
        const scale = Math.max(
          size.card / item.naturalWidth,
          size.base / item.naturalHeight,
        );
        const sw = size.card / scale,
          sh = size.base / scale;
        flat.drawImage(
          item,
          (item.naturalWidth - sw) / 2,
          (item.naturalHeight - sh) / 2,
          sw,
          sh,
          left,
          0,
          w,
          h,
        );
      }
      flat.fillStyle = shade;
      flat.fillRect(left, 0, w, h);
    }
    output.clearRect(0, 0, canvas.width, canvas.height);
    const cy = canvas.height / 2;
    const edge = Math.round(size.edge * ratio);
    const base = size.base * ratio;
    output.drawImage(
      strip,
      edge,
      0,
      strip.width - 2 * edge,
      h,
      edge,
      cy - base / 2,
      strip.width - 2 * edge,
      base,
    );
    for (let x = 0; x < edge; x++) {
      const height = heightAt((x + 0.5) / ratio, size) * ratio;
      const y = cy - height / 2;
      const right = strip.width - 1 - x;
      output.drawImage(strip, x, 0, 1, h, x, y, 1, height);
      output.drawImage(strip, right, 0, 1, h, right, y, 1, height);
    }
  }
  return {
    draw,
    dispose() {
      clearTimeout(timeout);
      images.forEach((image) => {
        image.onload = image.onerror = null;
      });
    },
  };
}
