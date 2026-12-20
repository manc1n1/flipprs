/* eslint-disable @typescript-eslint/no-explicit-any */
import styles from './Table.module.css';

import { useCallback, useMemo, useState } from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import {
  ArrowDownUp,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
} from 'lucide-react';

import { LoadingStatus, Skeleton } from '@/components/Skeleton';

export interface IColumn<T> {
  id: string;
  width?: string;
  skeleton?: React.ComponentProps<typeof Skeleton>;
  header?: React.ReactNode;
  accessor: keyof T | ((row: T) => any);
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  render?: (value: any, row: T) => React.ReactNode;
}

interface ISortConfig {
  columnIndex: number;
  direction: 'asc' | 'desc';
}

interface ITableProps<T> {
  columns: IColumn<T>[];
  data?: T[];
  loading?: boolean;
  placeholderRows?: number;
  variant?: 'default' | 'favourites';
}

export function Table<T extends Record<string, any>>({
  columns,
  data,
  loading = false,
  placeholderRows = 10,
  variant = 'default',
}: ITableProps<T>) {
  const isFavouriteTable = variant === 'favourites';
  const [sortConfig, setSortConfig] = useState<ISortConfig | null>(null);

  const getValue = useCallback(
    (row: T, accessor: keyof T | ((row: T) => unknown)): unknown => {
      return typeof accessor === 'function' ? accessor(row) : row[accessor];
    },
    [],
  );

  const sortedData = useMemo<T[]>(() => {
    if (!data) return [];

    if (!sortConfig) return data;

    const { columnIndex, direction } = sortConfig;
    const accessor = columns[columnIndex].accessor;

    return [...data].sort((a, b) => {
      const aVal = getValue(a, accessor);
      const bVal = getValue(b, accessor);

      if (aVal == bVal) return 0;
      if (aVal == null) return direction === 'asc' ? -1 : 1;
      if (bVal == null) return direction === 'asc' ? 1 : -1;

      return aVal! > bVal!
        ? direction === 'asc'
          ? 1
          : -1
        : direction === 'asc'
          ? -1
          : 1;
    });
  }, [columns, data, getValue, sortConfig]);

  const handleSort = (colIndex: number) => {
    if (columns[colIndex].sortable === false) return;

    if (!sortConfig || sortConfig.columnIndex !== colIndex) {
      setSortConfig({ columnIndex: colIndex, direction: 'asc' });
      return;
    }

    if (sortConfig.direction === 'asc') {
      setSortConfig({ columnIndex: colIndex, direction: 'desc' });
      return;
    }

    setSortConfig(null);
  };

  const getSortIndicator = (colIndex: number) => {
    if (!sortConfig || sortConfig.columnIndex !== colIndex)
      return (
        <div>
          &nbsp;
          <ArrowDownUp className={styles.sortIcon} />
        </div>
      );
    return sortConfig.direction === 'asc' ? (
      <div>
        &nbsp;
        <ArrowUpNarrowWide className={styles.sortIcon} />
      </div>
    ) : (
      <div>
        &nbsp;
        <ArrowDownWideNarrow className={styles.sortIcon} />
      </div>
    );
  };

  const busy = loading && !sortedData.length;
  const rows = busy
    ? Array.from({ length: placeholderRows }, () => undefined)
    : sortedData;
  const label = isFavouriteTable ? 'Favourites' : 'Recent trades';

  return (
    <div
      className={`${styles.tableContainer} ${isFavouriteTable ? styles.favTableContainer : ''}`}
    >
      <LoadingStatus>
        {busy
          ? `Loading ${label.toLowerCase()}`
          : `${label}, ${sortedData.length} ${sortedData.length === 1 ? 'row' : 'rows'} loaded`}
      </LoadingStatus>
      <div
        className={styles.scrollWrapper}
        role='region'
        aria-label={label}
        aria-busy={busy}
        tabIndex={0}
      >
        <table className={styles.table}>
          <colgroup>
            {columns.map((col) => (
              <col
                key={col.id}
                style={{ width: col.width }}
              />
            ))}
          </colgroup>
          <thead>
            <tr className={styles.tableHeaderRow}>
              {columns.map((col, colIndex) => (
                <th
                  className={styles.th}
                  key={col.id}
                  onClick={busy ? undefined : () => handleSort(colIndex)}
                >
                  <div
                    className={`${styles.label} ${styles[col.align ?? 'center']}`}
                  >
                    {col.header}
                    {col.sortable !== false && getSortIndicator(colIndex)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <LayoutGroup>
            <motion.tbody aria-hidden={busy || undefined}>
              {rows.map((row, rowIndex) => (
                <motion.tr
                  layout={!busy}
                  layoutId={row && `row-${row.id}-${rowIndex}`}
                  className={styles.tableBodyRow}
                  key={`${row?.id ?? 'row'}-${rowIndex}`}
                  transition={{
                    layout: {
                      type: 'tween',
                      duration: 0.8,
                      ease: [0.25, 0.1, 0.25, 1],
                    },
                  }}
                >
                  {columns.map((col) => {
                    const value = row && getValue(row, col.accessor);
                    return (
                      <td
                        className={styles.td}
                        key={col.id}
                      >
                        <div
                          className={`${styles.cellInner} ${styles[col.align ?? 'center']}`}
                        >
                          {!row ? (
                            <Skeleton
                              width='4rem'
                              height='0.875rem'
                              {...col.skeleton}
                            />
                          ) : col.render ? (
                            col.render(value, row)
                          ) : (
                            (value as React.ReactNode)
                          )}
                        </div>
                      </td>
                    );
                  })}
                </motion.tr>
              ))}
            </motion.tbody>
          </LayoutGroup>
        </table>
      </div>
    </div>
  );
}
