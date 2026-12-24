import { useState, useEffect, useRef } from 'react';

const UNITS = {
  minute: 'm',
  hour: 'h',
  day: 'd',
};

function formatAgo(count: number, unit: keyof typeof UNITS, short: boolean) {
  if (short) return `${count}${UNITS[unit]} ago`;
  return `${count} ${unit}${count === 1 ? '' : 's'} ago`;
}

export function useLastUpdateTime(unixTimestamp?: number, short = false) {
  const [label, setLabel] = useState('');
  const labelRef = useRef(label);

  useEffect(() => {
    labelRef.current = label;
  }, [label]);

  useEffect(() => {
    if (unixTimestamp == null) {
      setLabel('');
      return;
    }

    let timer: ReturnType<typeof setTimeout>;
    const utsMs = unixTimestamp * 1000;

    function compute(nowMs: number) {
      const diffSecs = Math.floor((nowMs - utsMs) / 1000);
      const diffMins = Math.floor(diffSecs / 60);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) {
        return {
          text: short ? 'just now' : 'a few seconds ago',
          nextDelayMs: (60 - diffSecs) * 1000,
        };
      } else if (diffMins < 60) {
        const next = ((diffMins + 1) * 60 - diffSecs) * 1000;
        return {
          text: formatAgo(diffMins, 'minute', short),
          nextDelayMs: next,
        };
      } else if (diffHours < 24) {
        const next = ((diffHours + 1) * 3600 - diffSecs) * 1000;
        return {
          text: formatAgo(diffHours, 'hour', short),
          nextDelayMs: next,
        };
      } else {
        const next = ((diffDays + 1) * 86400 - diffSecs) * 1000;
        return {
          text: formatAgo(diffDays, 'day', short),
          nextDelayMs: next,
        };
      }
    }

    function tick() {
      const { text, nextDelayMs } = compute(Date.now());
      if (text !== labelRef.current) setLabel(text);
      timer = setTimeout(tick, nextDelayMs);
    }

    tick();
    return () => clearTimeout(timer);
  }, [short, unixTimestamp]);

  return label;
}
