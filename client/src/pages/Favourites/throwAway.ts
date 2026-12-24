const DURATION_MS = 450;

export function throwAway(element: HTMLElement, button: HTMLElement) {
  const icon = button.querySelector('svg') ?? button;
  const from = element.getBoundingClientRect();
  const to = icon.getBoundingClientRect();
  const dx = to.left + to.width / 2 - from.left - from.width / 2;
  const dy = to.top + to.height / 4 - from.top - from.height / 2;
  const tilt = dx < 0 ? -1 : 1;
  const size = to.width / 2;

  const animation = element.animate(
    [
      {
        transform: 'none',
        opacity: 1,
        easing: 'cubic-bezier(0.4, 0, 0.7, 0.6)',
      },
      {
        offset: 0.5,
        transform: `translate(${dx * 0.45}px, ${dy * 0.3}px) rotate(${tilt * 4}deg) scale(0.4, 0.55)`,
        opacity: 1,
        easing: 'cubic-bezier(0.4, 0.3, 0.8, 0.7)',
      },
      {
        offset: 0.92,
        transform: `translate(${dx}px, ${dy * 0.92}px) rotate(${tilt * 10}deg) scale(${(size * 1.6) / from.width}, ${(size * 2.4) / from.height})`,
        opacity: 1,
      },
      {
        transform: `translate(${dx}px, ${dy}px) rotate(${tilt * 10}deg) scale(${size / from.width}, ${size / from.height})`,
        opacity: 0,
      },
    ],
    { duration: DURATION_MS, fill: 'forwards' },
  );

  return {
    finished: animation.finished,
    undo: () => {
      animation.onfinish = () => animation.cancel();
      animation.reverse();
    },
  };
}
