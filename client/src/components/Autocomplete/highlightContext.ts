import { createContext } from 'react';

import type { GlassHighlightProps } from '@/components/Glass/GlassHighlight';

export const HighlightContext = createContext<GlassHighlightProps>({
  index: -1,
  count: 0,
  height: 0,
});
