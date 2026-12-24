import type { ComponentProps, ReactNode } from 'react';

import type { Skeleton } from '@/components/Skeleton';

export type TCellValue = string | number | boolean | null | undefined;

export interface IColumn<T> {
  id: string;
  header: string;
  hideHeader?: boolean;
  width: string;
  align?: 'left' | 'center' | 'right';
  skeleton?: ComponentProps<typeof Skeleton>;
  sortBy?: (row: T) => TCellValue;
  firstSort?: 'asc' | 'desc';
  render: (row: T) => ReactNode;
}
