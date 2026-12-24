import styles from './Table.module.css';

import { useEffect, useMemo, useState, type RefObject } from 'react';
import { AnimatePresence } from 'framer-motion';

import GlassHighlight from '@/components/Glass/GlassHighlight';

const MAX_SLIDE_ROWS = 5;

interface IHoveredRow {
  index: number;
  height: number;
  top: number;
  pinnedWidth: number;
}

export function RowHighlight({
  body,
  count,
}: {
  body: RefObject<HTMLTableSectionElement | null>;
  count: number;
}) {
  const [hovered, setHovered] = useState<IHoveredRow | null>(null);

  const [scrolling, pinned] = useMemo(() => {
    const getItems = () => body.current?.rows ?? [];

    return [
      {
        getItems,
        getContents: (row: Element) => [...row.children].slice(1),
        keepColors: true,
      },
      {
        getItems,
        getContents: (row: Element) => [...row.children].slice(0, 1),
        keepColors: true,
      },
    ];
  }, [body]);

  useEffect(() => {
    const element = body.current;
    if (!element) return;

    const handleOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;

      const row = (e.target as Element).closest('tr');
      if (!row) return;

      const index = row.sectionRowIndex;
      const height = row.offsetHeight;
      const top = element.offsetTop;
      const pinnedWidth = row.cells[0].getBoundingClientRect().width;

      setHovered((prev) =>
        prev?.index === index &&
        prev.height === height &&
        prev.top === top &&
        prev.pinnedWidth === pinnedWidth
          ? prev
          : { index, height, top, pinnedWidth },
      );
    };
    const handleLeave = () => setHovered(null);

    element.addEventListener('pointerover', handleOver);
    element.addEventListener('pointerleave', handleLeave);

    return () => {
      element.removeEventListener('pointerover', handleOver);
      element.removeEventListener('pointerleave', handleLeave);
    };
  }, [body]);

  const visible = hovered && hovered.index < count ? hovered : null;
  const highlight = visible && {
    index: visible.index,
    count,
    height: visible.height,
    maxSlide: MAX_SLIDE_ROWS,
  };

  return (
    <AnimatePresence>
      {highlight && (
        <div
          key='scrolling'
          className={styles.highlight}
          style={{ top: visible.top }}
        >
          <GlassHighlight
            {...highlight}
            bendOptions={scrolling}
          />
        </div>
      )}
      {highlight && (
        <div
          key='pinned'
          className={styles.pinnedHighlight}
          style={{ top: visible.top }}
        >
          <div
            className={styles.pinnedView}
            style={{ width: visible.pinnedWidth }}
          >
            <div className={styles.pinnedGlass}>
              <GlassHighlight
                {...highlight}
                bendOptions={pinned}
              />
            </div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
