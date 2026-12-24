import styles from './GlassButton.module.css';

import { Children, useId, type ReactNode } from 'react';

import { useMelt } from './useMelt';

type Props = {
  className?: string;
  count?: number;
  meltOn?: string;
  children: ReactNode;
};

export default function GlassButtonGroup({
  className = '',
  children,
  count = Children.count(children),
  meltOn,
}: Props) {
  const melt = useMelt(meltOn);
  const id = useId().replace(/\W/g, '');
  const url = (name: string) => `url(#${id}-${name})`;
  const seams = Math.max(0, count - 1);

  return (
    <div
      className={`${styles.group} ${className}`}
      {...melt}
    >
      {seams > 0 && (
        <svg
          aria-hidden='true'
          className={styles.melt}
        >
          <defs>
            <path
              id={`${id}-outline`}
              data-melt='outline'
            />
            <path
              id={`${id}-outside`}
              data-melt='outside'
            />
            <clipPath id={`${id}-in`}>
              <use href={`#${id}-outline`} />
            </clipPath>
            <clipPath id={`${id}-out`}>
              <use
                href={`#${id}-outside`}
                clipRule='evenodd'
              />
            </clipPath>
            <linearGradient
              id={`${id}-tint`}
              data-melt='tint'
              gradientUnits='userSpaceOnUse'
              x1='0'
              y1='0'
              y2='0'
            >
              {Array.from({ length: seams * 2 }, (_, i) => (
                <stop key={i} />
              ))}
            </linearGradient>
            <linearGradient
              id={`${id}-rim`}
              className={styles.meltRim}
              x2='0'
              y2='1'
            >
              <stop />
              <stop
                offset='0.35'
                stopOpacity='0.4'
              />
              <stop
                offset='0.65'
                stopOpacity='0.4'
              />
              <stop offset='1' />
            </linearGradient>
            <filter
              id={`${id}-blur`}
              x='-50%'
              y='-100%'
              width='200%'
              height='300%'
            >
              <feGaussianBlur stdDeviation='5' />
            </filter>
          </defs>
          <g clipPath={url('out')}>
            <use
              className={styles.meltShadow}
              href={`#${id}-outline`}
              y='3'
              filter={url('blur')}
            />
            <use
              className={styles.meltEdge}
              href={`#${id}-outline`}
            />
          </g>
          <g clipPath={url('in')}>
            <use
              href={`#${id}-outline`}
              fill={url('tint')}
            />
            <use
              className={styles.meltShade}
              href={`#${id}-outside`}
              y='9.7'
              filter={url('blur')}
            />
            <use
              href={`#${id}-outline`}
              fill='none'
              stroke={url('rim')}
              strokeWidth='2'
            />
          </g>
        </svg>
      )}
      {children}
    </div>
  );
}
