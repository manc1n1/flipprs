import { useMemo, useState } from 'react';

import type { IColumn, TCellValue } from './types';

interface ISort {
  columnId: string;
  direction: 'asc' | 'desc';
}

function compare(
  a: NonNullable<TCellValue>,
  b: NonNullable<TCellValue>,
): number {
  if (typeof a === 'string' && typeof b === 'string') {
    return a.localeCompare(b, undefined, { numeric: true });
  }

  return Number(a) - Number(b);
}

function loadSort(storageKey?: string): ISort | null {
  if (!storageKey) return null;

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    const valid =
      typeof saved?.columnId === 'string' &&
      (saved.direction === 'asc' || saved.direction === 'desc');

    return valid ? saved : null;
  } catch {
    return null;
  }
}

function saveSort(storageKey: string, sort: ISort | null) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(sort));
  } catch {
    // Storage is unavailable.
  }
}

export function useSortedRows<T>(
  rows: T[],
  columns: IColumn<T>[],
  sortStorageKey?: string,
) {
  const [sort, setSort] = useState(() => loadSort(sortStorageKey));

  const sortedRows = useMemo(() => {
    const getValue = columns.find((col) => col.id === sort?.columnId)?.sortBy;

    if (!sort || !getValue) return rows;

    const sign = sort.direction === 'asc' ? 1 : -1;

    return [...rows].sort((rowA, rowB) => {
      const a = getValue(rowA);
      const b = getValue(rowB);

      if (a == null || b == null) return Number(a == null) - Number(b == null);

      return sign * compare(a, b);
    });
  }, [columns, rows, sort]);

  const toggleSort = ({ id, firstSort = 'desc' }: IColumn<T>) => {
    let next: ISort | null = null;

    if (sort?.columnId !== id) {
      next = { columnId: id, direction: firstSort };
    } else if (sort.direction === firstSort) {
      next = { columnId: id, direction: firstSort === 'asc' ? 'desc' : 'asc' };
    }

    setSort(next);
    if (sortStorageKey) saveSort(sortStorageKey, next);
  };

  return { sortedRows, sort, toggleSort };
}
