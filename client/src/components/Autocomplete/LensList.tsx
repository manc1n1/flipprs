import { forwardRef, useContext, type HTMLAttributes } from 'react';

import Lens from '@/components/Lens';

import { LensContext } from './lensContext';

const MAX_SLIDE_ROWS = 5;

export const LensList = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(function LensList({ children, ...props }, ref) {
  const lens = useContext(LensContext);

  return (
    <div
      ref={ref}
      {...props}
    >
      {lens.index >= 0 && lens.index < lens.count && (
        <Lens
          {...lens}
          maxSlide={MAX_SLIDE_ROWS}
        />
      )}
      {children}
    </div>
  );
});
