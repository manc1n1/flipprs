import { createContext } from 'react';

export type LensProps = { index: number; count: number; height: number };

export const LensContext = createContext<LensProps>({
  index: -1,
  count: 0,
  height: 0,
});
