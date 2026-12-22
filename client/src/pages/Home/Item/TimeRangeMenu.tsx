import styles from './Item.module.css';

import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

import Lens from '@/components/Lens';

import type { TTIME_RANGE_KEY } from '@/types/chart';

import { TIME_RANGE_ORDER } from '@/constants';

type Props = {
  range: TTIME_RANGE_KEY;
  loading: boolean;
  onChange: (range: TTIME_RANGE_KEY) => void;
};

type Gesture = {
  id: number;
  startX: number;
  startPosition: number;
  step: number;
  tapIndex: number;
  sliding: boolean;
};

function clampPosition(value: number) {
  return Math.max(0, Math.min(TIME_RANGE_ORDER.length - 1, value));
}

export default function TimeRangeMenu({ range, loading, onChange }: Props) {
  const name = useId();
  const reduced = useReducedMotion();
  const container = useRef<HTMLDivElement>(null);
  const pointer = useRef<Gesture | null>(null);
  const selected = TIME_RANGE_ORDER.indexOf(range);
  const [preview, setPreview] = useState<number | null>(null);
  const position = useMotionValue(selected);
  const lift = useSpring(0, { stiffness: 540, damping: 29, mass: 0.75 });

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    function block(event: TouchEvent) {
      if (pointer.current?.sliding && event.cancelable) event.preventDefault();
    }
    element.addEventListener('touchmove', block, { passive: false });
    return () => element.removeEventListener('touchmove', block);
  }, []);

  function start(event: PointerEvent<HTMLDivElement>) {
    if (loading || !event.isPrimary || event.button !== 0 || pointer.current)
      return;

    const inputs = event.currentTarget.querySelectorAll('input');
    const { left } = inputs[0].getBoundingClientRect();
    const { right } = inputs[inputs.length - 1].getBoundingClientRect();
    const step = (right - left) / inputs.length;
    const pressed = (event.clientX - left) / step - 0.5;
    const tapIndex = Math.round(clampPosition(pressed));
    const glass = position.get();

    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = {
      id: event.pointerId,
      startX: event.clientX,
      startPosition: Math.abs(pressed - glass) <= 0.5 ? glass : tapIndex,
      step,
      tapIndex,
      sliding: false,
    };
  }

  function slide(event: PointerEvent<HTMLDivElement>) {
    const drag = pointer.current;
    if (!drag || drag.id !== event.pointerId || loading) return;
    const delta = event.clientX - drag.startX;
    if (!drag.sliding && Math.abs(delta) < 4) return;

    if (!drag.sliding) {
      drag.sliding = true;
      if (!reduced) lift.set(1);
    }
    position.jump(clampPosition(drag.startPosition + delta / drag.step));
    setPreview(Math.round(position.get()));
  }

  function cancel(event: PointerEvent<HTMLDivElement>) {
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null;
    lift.set(0);
    setPreview(null);
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    const drag = pointer.current;
    if (!drag || drag.id !== event.pointerId) return;
    cancel(event);
    if (loading) return;

    if (!drag.sliding) {
      const bounds = event.currentTarget.getBoundingClientRect();
      if (event.clientY < bounds.top || event.clientY > bounds.bottom) return;
    }

    const index = drag.sliding ? Math.round(position.get()) : drag.tapIndex;
    const input = event.currentTarget.querySelectorAll('input')[index];
    input.focus({ preventScroll: true });
    onChange(TIME_RANGE_ORDER[index]);
  }

  return (
    <div
      ref={container}
      role='radiogroup'
      aria-label='Chart time range'
      aria-busy={loading}
      className={styles.timestepContainer}
      data-sliding={preview !== null || undefined}
      onPointerDown={start}
      onPointerMove={slide}
      onPointerUp={release}
      onPointerCancel={cancel}
      onLostPointerCapture={(event) => {
        if (event.target === event.currentTarget) cancel(event);
      }}
    >
      <Lens
        axis='x'
        className={styles.rangeLens}
        index={selected}
        count={TIME_RANGE_ORDER.length}
        height='100%'
        position={position}
        lift={lift}
        held={preview !== null}
      />
      {TIME_RANGE_ORDER.map((key, index) => (
        <label
          key={key}
          className={styles.rangeButton}
          data-highlighted={index === (preview ?? selected) || undefined}
        >
          <input
            className={styles.controlInput}
            type='radio'
            name={name}
            value={key}
            checked={range === key}
            onChange={() => onChange(key)}
            disabled={loading && key !== range}
          />
          <span className={styles.rangeLabel}>{key}</span>
        </label>
      ))}
    </div>
  );
}
