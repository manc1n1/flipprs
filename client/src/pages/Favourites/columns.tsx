import styles from './Favourites.module.css';

import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HeartMinus } from 'lucide-react';

import type { IColumn } from '@/components/Table';
import WikiImage from '@/components/WikiImage';
import { PriceChange } from '@/components/ItemMetrics/PriceChange';
import { LastUpdateTime } from '@/components/ItemMetrics/LastUpdateTime';
import { Margin } from '@/components/ItemMetrics/Margin';
import { Volume } from '@/components/ItemMetrics/Volume';
import { ROI } from '@/components/ItemMetrics/ROI';
import { BuyLimit } from '@/components/ItemMetrics/BuyLimit';
import { PotentialProfit } from '@/components/ItemMetrics/PotentialProfit';

import { getItemMetrics } from '@/utils/metrics';
import { formatCompactNumber } from '@/utils/formatters';

import type { TItem } from '@/types/item';

const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

const renderPrice = (value: number | null, timestamp: number | null) =>
  value == null ? null : (
    <div>
      <div className={styles.price}>
        <PriceChange
          value={value}
          formatter={formatCompactNumber}
        />
      </div>
      {timestamp != null && (
        <div className={styles.tradeTime}>
          <LastUpdateTime
            timestamp={timestamp}
            short
          />
        </div>
      )}
    </div>
  );

const getMetrics = (item: TItem) =>
  item.high != null && item.low != null ? getItemMetrics(item) : null;

export const getFavouriteColumns = (
  toggleFavourite: (itemId: number) => Promise<void>,
): IColumn<TItem>[] => [
  {
    id: 'name',
    header: 'Item',
    width: 'clamp(10rem, 40vw, 16rem)',
    align: 'left',
    skeleton: { width: '10rem' },
    sortBy: (item) => item.name,
    firstSort: 'asc',
    render: (item) => (
      <Link
        to={`/item/${item.id}`}
        className={styles.itemLink}
        onClick={scrollToTop}
      >
        <WikiImage
          icon={item.icon}
          alt=''
        />
        <span className={styles.itemName}>{item.name}</span>
      </Link>
    ),
  },
  {
    id: 'high',
    header: 'Buy price',
    width: '9rem',
    align: 'right',
    skeleton: { width: '5rem' },
    sortBy: (item) => item.high,
    render: (item) => renderPrice(item.high, item.highTime),
  },
  {
    id: 'low',
    header: 'Sell price',
    width: '9rem',
    align: 'right',
    skeleton: { width: '5rem' },
    sortBy: (item) => item.low,
    render: (item) => renderPrice(item.low, item.lowTime),
  },
  {
    id: 'margin',
    header: 'Margin',
    width: '8rem',
    align: 'right',
    sortBy: (item) => getMetrics(item)?.marginValue,
    render: (item) =>
      getMetrics(item)?.marginValue ? (
        <div className={styles.profit}>
          <Margin item={item} />
        </div>
      ) : null,
  },
  {
    id: 'roi',
    header: 'ROI',
    width: '6rem',
    align: 'right',
    skeleton: { width: '3rem' },
    sortBy: (item) => getMetrics(item)?.roiValue,
    render: (item) =>
      getMetrics(item)?.roiValue ? (
        <div className={styles.profit}>
          <ROI item={item} />
        </div>
      ) : null,
  },
  {
    id: 'volume',
    header: 'Volume',
    width: '7rem',
    align: 'right',
    skeleton: { width: '3.5rem' },
    sortBy: (item) => item.volume,
    render: (item) => (item.volume ? <Volume volume={item.volume} /> : null),
  },
  {
    id: 'limit',
    header: 'Buy limit',
    width: '7rem',
    align: 'right',
    skeleton: { width: '3rem' },
    sortBy: (item) => item.limit,
    render: (item) => (item.limit ? <BuyLimit item={item} /> : null),
  },
  {
    id: 'potentialProfit',
    header: 'Potential profit',
    width: '10rem',
    align: 'right',
    skeleton: { width: '5rem' },
    sortBy: (item) =>
      item.limit != null ? getMetrics(item)?.potentialProfitValue : null,
    render: (item) =>
      getMetrics(item)?.potentialProfitValue ? (
        <div className={styles.profit}>
          <PotentialProfit item={item} />
        </div>
      ) : null,
  },
  {
    id: 'favourite',
    header: 'Remove favourite',
    hideHeader: true,
    width: '4.5rem',
    skeleton: { width: '1.5rem', height: '1.5rem', borderRadius: '50%' },
    render: (item) => (
      <motion.button
        type='button'
        aria-label={`Remove ${item.name} from favourites`}
        onClick={() => void toggleFavourite(item.id)}
        className={`${styles.motionButton} ${styles.removeButton}`}
        whileTap={{ scale: 0.95 }}
      >
        <HeartMinus />
      </motion.button>
    ),
  },
];
