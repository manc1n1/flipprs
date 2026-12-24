import styles from './Carousel.module.css';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'framer-motion';
import { ExternalLink } from 'lucide-react';

import { createRibbon, heightAt, layout, wrap, type Layout } from './ribbon';

import { LoadingStatus, Skeleton } from '@/components/Skeleton';

import type { INewsItemResponse } from '@/types/news';

type Props = {
  loading?: boolean;
  cards: readonly INewsItemResponse[];
  initialIndex?: number;
  className?: string;
};

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

function Card({
  title,
  description,
  categories,
  link,
  publishDate,
  active,
  focusCard,
}: INewsItemResponse & {
  active: boolean;
  focusCard: () => void;
}) {
  const date = new Date(publishDate);
  return (
    <article
      className={styles.card}
      aria-current={active || undefined}
    >
      <div className={styles.meta}>
        {categories.map((badge) => (
          <span key={badge}>{badge}</span>
        ))}
        <time dateTime={publishDate}>
          {isNaN(date.valueOf()) ? publishDate : dateFormat.format(date)}
        </time>
      </div>
      <h2>{title}</h2>
      <p>{description}</p>
      {!active && (
        <button
          type='button'
          tabIndex={-1}
          aria-label={`Center ${title}`}
          onClick={focusCard}
        />
      )}
      {active && (
        <motion.a
          href={link}
          draggable={false}
          aria-label={`Open ${title}`}
          className={styles.motionButton}
          whileTap={{ scale: 0.95 }}
        >
          <ExternalLink />
        </motion.a>
      )}
    </article>
  );
}

export function Carousel({
  cards,
  loading,
  initialIndex = 0,
  className = '',
}: Props) {
  const gallery = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const position = useMotionValue(initialIndex);
  const target = useRef(initialIndex);
  const start = useRef(0);
  const dragged = useRef(false);
  const [selected, setSelected] = useState(initialIndex);
  const [center, setCenter] = useState(initialIndex);
  const [size, setSize] = useState<Layout>();
  const x = useTransform(position, (value) => -value * (size?.pitch ?? 0));
  useMotionValueEvent(position, 'change', (value) =>
    setCenter(Math.round(value)),
  );

  useLayoutEffect(() => {
    const node = gallery.current!;
    const measure = () => {
      const width = node.clientWidth;
      setSize((prev) => (prev?.width === width ? prev : layout(width)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const ribbon = useRef<ReturnType<typeof createRibbon> | null>(null);
  const [ready, setReady] = useState<Set<number>>(() => new Set());

  useLayoutEffect(() => {
    if (loading || !cards.length) return;
    setReady(new Set());
    const instance = createRibbon(
      canvas.current!,
      cards.map((card) => card.imageUrl),
      (index) => setReady((prev) => new Set(prev).add(index)),
    );
    ribbon.current = instance;
    return () => {
      ribbon.current = null;
      instance.dispose();
    };
  }, [cards, loading]);

  useLayoutEffect(() => {
    const instance = ribbon.current;
    if (!instance || !size?.width || !size.height) return;
    const paint = () => instance.draw(position.get(), size);
    paint();
    return position.on('change', paint);
  }, [size, cards, position, loading, ready]);
  useEffect(() => () => position.stop(), [position]);

  function settle(index: number, velocity = position.getVelocity()) {
    target.current = Math.round(index);
    setSelected(target.current);
    position.stop();
    if (reduced) position.set(target.current);
    else
      animate(position, target.current, {
        type: 'spring',
        stiffness: 165,
        damping: 15,
        mass: 1,
        velocity: Math.max(-5, Math.min(5, velocity)),
        restDelta: 0.0005,
        restSpeed: 0.005,
      });
  }

  if (loading) {
    return (
      <motion.section
        ref={gallery}
        className={styles.preview}
        style={{ height: size?.height }}
      >
        <LoadingStatus>Loading news</LoadingStatus>
        {size &&
          size.pitch > 0 &&
          Array.from(
            { length: 2 * Math.ceil(size.width / size.pitch / 2) + 1 },
            (_, i) => (
              <Skeleton
                key={i}
                width={size.card}
                height={size.base}
                borderRadius='1rem'
              />
            ),
          )}
      </motion.section>
    );
  }

  const radius = size?.pitch ? Math.ceil(size.width / size.pitch / 2) + 1 : 0;
  return (
    <motion.section
      ref={gallery}
      className={`${styles.gallery} ${className}`}
      aria-label='carousel'
      aria-roledescription='carousel'
      tabIndex={0}
      initial={reduced ? false : { opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55 }}
      onPointerDownCapture={() => {
        dragged.current = false;
      }}
      onClickCapture={(event) => {
        if (dragged.current && event.detail) {
          event.stopPropagation();
          event.preventDefault();
        }
      }}
      onClick={(event) => {
        // The curved portions extend beyond each rectangular HTML card.
        if (!size || !cards.length || event.target !== event.currentTarget)
          return;
        const rect = event.currentTarget.getBoundingClientRect();
        const px = event.clientX - rect.left;
        const py = event.clientY - rect.top;
        const index = position.get() + (px - size.width / 2) / size.pitch;
        if (
          Math.abs(index - Math.round(index)) * size.pitch <= size.card / 2 &&
          Math.abs(py - size.height / 2) <= heightAt(px, size) / 2
        )
          settle(index);
      }}
      onPanStart={() => {
        dragged.current = true;
        position.stop();
        start.current = position.get();
      }}
      onPan={(_, { offset }) => {
        if (size) position.set(start.current - offset.x / size.pitch);
      }}
      onPanEnd={(_, { offset, velocity }) => {
        if (!size) return;
        const speed = -velocity.x / size.pitch;
        const momentum = reduced ? 0 : Math.max(-2, Math.min(2, speed * 0.19));
        settle(start.current - offset.x / size.pitch + momentum, speed);
      }}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        event.currentTarget.focus({ preventScroll: true });
        settle(target.current + (event.key === 'ArrowRight' ? 1 : -1));
      }}
    >
      {!ready.has(wrap(selected, cards.length)) && (
        <LoadingStatus>Loading news image</LoadingStatus>
      )}
      <canvas
        ref={canvas}
        className={styles.surface}
        style={{ height: size?.height }}
        aria-hidden='true'
      />
      {size && cards.length > 0 && (
        <motion.div
          className={styles.track}
          style={{ x }}
        >
          {Array.from({ length: radius * 2 + 1 }, (_, slot) => {
            const index = center + slot - radius;
            const cardIndex = wrap(index, cards.length);
            const data = cards[cardIndex];
            return (
              <div
                key={index}
                className={styles.slot}
                style={{
                  left: index * size.pitch - size.card / 2,
                  top: -size.base / 2,
                  width: size.card,
                  height: size.base,
                }}
              >
                {!ready.has(cardIndex) ? (
                  <Skeleton
                    height='100%'
                    borderRadius='1rem'
                  />
                ) : (
                  <Card
                    {...data}
                    active={selected === index}
                    focusCard={() => {
                      gallery.current?.focus({ preventScroll: true });
                      settle(index);
                    }}
                  />
                )}
              </div>
            );
          })}
        </motion.div>
      )}
    </motion.section>
  );
}
