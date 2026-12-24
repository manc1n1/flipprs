import styles from './RecentTradesTable.module.css';

import { PriceChange } from '@/components/ItemMetrics/PriceChange';
import { Volume } from '@/components/ItemMetrics/Volume';

import { formatCompactNumber, formatTimestamp } from '@/utils/formatters';

import type { IColumn } from '@/components/Table/types';
import type { TTimeseries } from '@/types/chart';

export const columns: IColumn<TTimeseries>[] = [
  {
    id: 'timestamp',
    header: 'Time',
    width: '6rem',
    render: (row) => (
      <div className={styles.timestamp}>{formatTimestamp(row.timestamp)}</div>
    ),
  },
  {
    id: 'avgHighPrice',
    header: 'Buy price',
    width: '8rem',
    align: 'right',
    render: (row) =>
      row.avgHighPrice == null ? null : (
        <div className={styles.price}>
          <PriceChange
            value={row.avgHighPrice}
            formatter={formatCompactNumber}
          />
        </div>
      ),
  },
  {
    id: 'highPriceVolume',
    header: 'Buy volume',
    width: '7rem',
    align: 'right',
    render: (row) =>
      row.highPriceVolume ? <Volume volume={row.highPriceVolume} /> : null,
  },
  {
    id: 'avgLowPrice',
    header: 'Sell price',
    width: '8rem',
    align: 'right',
    render: (row) =>
      row.avgLowPrice == null ? null : (
        <div className={styles.price}>
          <PriceChange
            value={row.avgLowPrice}
            formatter={formatCompactNumber}
          />
        </div>
      ),
  },
  {
    id: 'lowPriceVolume',
    header: 'Sell volume',
    width: '7rem',
    align: 'right',
    render: (row) =>
      row.lowPriceVolume ? <Volume volume={row.lowPriceVolume} /> : null,
  },
];
