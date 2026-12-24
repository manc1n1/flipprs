import { forwardRef, useContext, type HTMLAttributes } from 'react';

import { HighlightContext } from './highlightContext';

import GlassHighlight from '@/components/Glass/GlassHighlight';

const MAX_SLIDE_ROWS = 5;

export const HighlightList = forwardRef<
  HTMLDivElement,
  HTMLAttributes<HTMLDivElement>
>(function HighlightList({ children, ...props }, ref) {
  const highlight = useContext(HighlightContext);

  return (
    <div
      ref={ref}
      {...props}
    >
      {highlight.index >= 0 && highlight.index < highlight.count && (
        <GlassHighlight
          {...highlight}
          maxSlide={MAX_SLIDE_ROWS}
        />
      )}
      {children}
    </div>
  );
});
