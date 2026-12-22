import { createContext } from 'react';

import type { LensProps } from '@/components/Lens';

export const LensContext = createContext<LensProps>({
  index: -1,
  count: 0,
  height: 0,
});
