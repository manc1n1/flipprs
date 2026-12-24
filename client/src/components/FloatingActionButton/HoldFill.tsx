import styles from './FloatingActionButton.module.css';

import { useRef } from 'react';
import { useMotionValueEvent, type MotionValue } from 'framer-motion';

import { GLASS_PIXEL } from '@/components/Glass/lens';

const BLOCK = 2 * GLASS_PIXEL;

const SCATTER = 7;

function getNoise(column: number, row: number) {
  const noise = Math.sin(column * 12.9898 + row * 78.233) * 43758.5453;
  return noise - Math.floor(noise);
}

export default function HoldFill({
  progress,
}: {
  progress: MotionValue<number>;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useMotionValueEvent(progress, 'change', (value) => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const { clientWidth, clientHeight } = canvas.parentElement!;
    const columns = Math.ceil(clientWidth / BLOCK);
    const rows = Math.ceil(clientHeight / BLOCK);
    /* Setting the size also clears the canvas. */
    canvas.width = columns;
    canvas.height = rows;
    context.fillStyle = getComputedStyle(canvas).color;

    const front = value * (columns + SCATTER);
    for (let column = 0; column < Math.min(front, columns); column++) {
      for (let row = 0; row < rows; row++) {
        if (column + getNoise(column, row) * SCATTER < front) {
          context.fillRect(column, row, 1, 1);
        }
      }
    }
  });

  return (
    <span className={styles.fill}>
      <canvas
        ref={ref}
        width={0}
        height={0}
      />
    </span>
  );
}
