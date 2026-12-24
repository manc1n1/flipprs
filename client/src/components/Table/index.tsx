import styles from './Table.module.css';

import { useRef, type Key, type ReactNode, type Ref } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronsUpDown, ChevronUp } from 'lucide-react';

import { LoadingStatus, Skeleton } from '@/components/Skeleton';

import { RowHighlight } from './RowHighlight';
import { useScrollHandover } from './useScrollHandover';
import { useSortedRows } from './useSortedRows';

import type { IColumn } from './types';

export type { IColumn } from './types';

const SORT_ICONS = {
  none: ChevronsUpDown,
  ascending: ChevronUp,
  descending: ChevronDown,
};

const ROW_TRANSITION = {
  layout: {
    type: 'tween',
    duration: 0.25,
    ease: [0.25, 0.1, 0.25, 1],
  },
} as const;

interface ITableProps<T> {
  label: string;
  columns: IColumn<T>[];
  rows?: T[];
  getRowKey: (row: T) => Key;
  loading?: boolean;
  placeholderRows?: number;
  fullPage?: boolean;
  ref?: Ref<HTMLDivElement>;
  sortStorageKey?: string;
}

const NO_ROWS: never[] = [];

export function Table<T>({
  label,
  columns,
  rows = NO_ROWS,
  getRowKey,
  loading = false,
  placeholderRows = 10,
  fullPage = false,
  ref,
  sortStorageKey,
}: ITableProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null);
  useScrollHandover(scrollRef);
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const reduceMotion = useReducedMotion();
  const { sortedRows, sort, toggleSort } = useSortedRows(
    rows,
    columns,
    sortStorageKey,
  );

  const busy = loading && rows.length === 0;
  const status = busy
    ? `Loading ${label.toLowerCase()}`
    : `${label}, ${rows.length} ${rows.length === 1 ? 'row' : 'rows'} loaded`;

  return (
    <div
      ref={ref}
      className={`${styles.tableContainer} ${fullPage ? styles.fullPage : ''}`}
    >
      <LoadingStatus>{status}</LoadingStatus>
      <div
        ref={scrollRef}
        className={styles.scrollWrapper}
        role='region'
        aria-label={label}
        aria-busy={busy}
        tabIndex={0}
        onScroll={({ currentTarget }) =>
          currentTarget.toggleAttribute(
            'data-scrolled',
            currentTarget.scrollLeft > 0,
          )
        }
      >
        <div className={styles.content}>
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
              <tr>
                {columns.map((col) => (
                  <HeaderCell
                    key={col.id}
                    column={col}
                    direction={
                      sort?.columnId === col.id ? sort.direction : undefined
                    }
                    disabled={busy}
                    onSort={() => toggleSort(col)}
                  />
                ))}
              </tr>
            </thead>
            {busy ? (
              <tbody aria-hidden='true'>
                {Array.from({ length: placeholderRows }, (_, index) => (
                  <tr
                    key={index}
                    className={styles.row}
                  >
                    {columns.map((col) => (
                      <Cell
                        key={col.id}
                        align={col.align}
                      >
                        <Skeleton
                          width='4rem'
                          height='0.875rem'
                          {...col.skeleton}
                        />
                      </Cell>
                    ))}
                  </tr>
                ))}
              </tbody>
            ) : (
              <tbody ref={bodyRef}>
                {sortedRows.map((row) => (
                  <motion.tr
                    layout={!reduceMotion}
                    key={getRowKey(row)}
                    className={styles.row}
                    transition={ROW_TRANSITION}
                  >
                    {columns.map((col) => (
                      <Cell
                        key={col.id}
                        align={col.align}
                      >
                        {col.render(row)}
                      </Cell>
                    ))}
                  </motion.tr>
                ))}
              </tbody>
            )}
          </table>
          {!busy && (
            <RowHighlight
              body={bodyRef}
              count={rows.length}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function HeaderCell<T>({
  column,
  direction,
  disabled,
  onSort,
}: {
  column: IColumn<T>;
  direction?: 'asc' | 'desc';
  disabled: boolean;
  onSort: () => void;
}) {
  const { header, hideHeader, sortBy, align = 'center' } = column;
  const className = `${styles.label} ${styles[align]}`;

  if (!sortBy) {
    return (
      <th
        scope='col'
        className={styles.th}
      >
        <div className={className}>
          <span className={hideHeader ? styles.visuallyHidden : undefined}>
            {header}
          </span>
        </div>
      </th>
    );
  }

  const ariaSort = !direction
    ? 'none'
    : direction === 'asc'
      ? 'ascending'
      : 'descending';
  const SortIcon = SORT_ICONS[ariaSort];

  return (
    <th
      scope='col'
      className={styles.th}
      aria-sort={ariaSort}
    >
      <button
        type='button'
        className={`${className} ${styles.sortButton}`}
        disabled={disabled}
        onClick={onSort}
      >
        {header}
        <SortIcon
          className={styles.sortIcon}
          aria-hidden='true'
        />
      </button>
    </th>
  );
}

function Cell({
  align = 'center',
  children,
}: {
  align?: 'left' | 'center' | 'right';
  children: ReactNode;
}) {
  return (
    <td className={styles.td}>
      <div className={`${styles.cellInner} ${styles[align]}`}>
        {children ?? <span className={styles.empty}>–</span>}
      </div>
    </td>
  );
}
