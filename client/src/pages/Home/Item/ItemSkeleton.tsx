import styles from './Item.module.css';
import header from '@/components/ItemHeader/ItemHeader.module.css';
import pressure from '@/components/BuySellPressureBar/BuySellPressureBar.module.css';
import details from '@/components/ItemDetails/ItemDetails.module.css';

import { LoadingStatus, Skeleton } from '@/components/Skeleton';
import RecentTradesTable from '@/components/RecentTradesTable';

function HeaderSkeleton() {
  return (
    <div className={header.container}>
      <div className={header.layout}>
        <div className={header.item}>
          <Skeleton
            width='2rem'
            height='2rem'
          />
          <Skeleton width='min(50%, 12rem)' />
          <div className={header.favouriteMotionButton}>
            <Skeleton
              width='1.5rem'
              height='1.5rem'
              borderRadius='50%'
            />
          </div>
        </div>
        <div className={header.summary}>
          <div className={header.currentPrice}>
            <Skeleton
              width='8rem'
              height='1lh'
            />
          </div>
          <div className={header.priceChangeInfoRow}>
            <Skeleton width='10rem' />
          </div>
        </div>
        <div className={header.timestamp}>
          <Skeleton
            width='10rem'
            height='1lh'
          />
        </div>
        <div className={header.subheader}>
          <Skeleton
            width='4rem'
            height='1rem'
          />
          <Skeleton
            width='9.5rem'
            height='var(--control-size)'
          />
        </div>
      </div>
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <Skeleton
      height='100%'
      borderRadius='1rem'
    />
  );
}

export function PressureSkeleton() {
  return (
    <div
      className={pressure.container}
      aria-hidden='true'
    >
      <div className={pressure.title}>
        <Skeleton
          width='9rem'
          height='1lh'
        />
      </div>
      <div className={pressure.barRow}>
        <Skeleton
          width='2rem'
          height='1lh'
        />
        <Skeleton height='0.5rem' />
        <Skeleton
          width='2rem'
          height='1lh'
        />
      </div>
      <div className={pressure.stats}>
        {['start', 'center', 'end'].map((position) => (
          <div
            key={position}
            style={{ justifySelf: position }}
          >
            <div className={pressure.label}>
              <Skeleton
                width='4rem'
                height='1lh'
              />
            </div>
            <Skeleton
              width='4rem'
              height='1lh'
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function DetailsSkeleton() {
  return (
    <div className={details.skeleton}>
      <Skeleton
        height='100%'
        borderRadius='1rem'
      />
    </div>
  );
}

function RecentTradesSkeleton() {
  return (
    <>
      <div className={styles.sectionTitle}>Recent trades</div>
      <RecentTradesTable loading />
    </>
  );
}

export default function ItemSkeleton() {
  return (
    <div className={styles.itemContainer}>
      <LoadingStatus>Loading item</LoadingStatus>
      <HeaderSkeleton />
      <div className={styles.chartStage}>
        <ChartSkeleton />
      </div>
      <div className={styles.chartControls}>
        <div className={styles.rangeMenu}>
          <Skeleton
            height='calc(var(--control-size) + 0.5rem)'
            borderRadius='var(--glass-pixel)'
          />
        </div>
        <div className={styles.chartSwitch}>
          <Skeleton
            width='3.5rem'
            height='1.625rem'
            borderRadius='var(--glass-pixel)'
          />
        </div>
      </div>
      <PressureSkeleton />
      <DetailsSkeleton />
      <RecentTradesSkeleton />
    </div>
  );
}
