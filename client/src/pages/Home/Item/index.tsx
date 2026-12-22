import styles from './Item.module.css';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AreaData, HistogramData, UTCTimestamp } from 'lightweight-charts';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { TrendingUp, TrendingUpDown } from 'lucide-react';

import { LoadingStatus } from '@/components/Skeleton';
import ItemSkeleton, { ChartSkeleton, PressureSkeleton } from './ItemSkeleton';
import TimeRangeMenu from './TimeRangeMenu';
import ItemHeader from '@/components/ItemHeader';
import { Chart } from '@/components/Chart';
import ItemDetails from '@/components/ItemDetails';
import BuySellPressureBar from '@/components/BuySellPressureBar';
import RecentTradesTable from '@/components/RecentTradesTable';

import { useItemDetailQuery } from '@/hooks/useItemDetailQuery';
import { useTimeseriesQuery } from '@/hooks/useTimeseriesQuery';
import { useHistoryTimeseriesQuery } from '@/hooks/useHistoryTimeseriesQuery';
import { useFavicon } from '@/hooks/useFavicon';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

import { formatCompactNumber } from '@/utils/formatters';
import { buildIconUrl } from '@/utils/buildIconUrl';

import type { TAChart, TTIME_RANGE_KEY } from '@/types/chart';
import type { TItem, TPriceChangeSummary } from '@/types/item';

import { RANGE_TO_SECONDS, RANGE_TO_STEP, TIME_RANGE_ORDER } from '@/constants';

function parseRange(value: string | null): TTIME_RANGE_KEY | null {
  const upper = value?.toUpperCase();

  return TIME_RANGE_ORDER.find((key) => key === upper) ?? null;
}

function getMostRecentItemTrade(item: TItem): {
  price: number;
  timestamp: number;
  type: 'high' | 'low';
} {
  return item.highTime >= item.lowTime
    ? { price: item.high, timestamp: item.highTime, type: 'high' }
    : { price: item.low, timestamp: item.lowTime, type: 'low' };
}

function getRangeFilteredSeries<T>(
  series: T[],
  range: TTIME_RANGE_KEY,
  getTime: (ts: T) => number,
): T[] {
  if (range === 'MAX') return series;

  const seconds = RANGE_TO_SECONDS[range];
  const now = Math.floor(Date.now() / 1000);
  const from = now - seconds;

  return series.filter((ts) => getTime(ts) >= from);
}

function getPriceChangeSummary(
  item: TItem,
  series: AreaData<UTCTimestamp>[],
): TPriceChangeSummary | null {
  if (!series.length) return null;

  const oldestPrice = series[0].value;
  const latestTrade = getMostRecentItemTrade(item);

  if (oldestPrice === 0) return null;

  const valueChange = latestTrade.price - oldestPrice;
  const percentChange = (valueChange / oldestPrice) * 100;

  return {
    valueChange,
    percentChange,
    recentPrice: latestTrade.price,
    latestTrade: latestTrade.timestamp,
    oldestPrice,
  };
}

const Item = ({ itemId }: { itemId: number }) => {
  const { item, loading } = useItemDetailQuery(itemId);
  const reduceMotion = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();
  const [range, setRange] = useState<TTIME_RANGE_KEY>(
    () => parseRange(searchParams.get('range')) ?? '1D',
  );
  const urlRange = searchParams.get('range');

  useEffect(() => {
    if (urlRange === range) return;

    setSearchParams(
      (params) => {
        params.set('range', range);
        return params;
      },
      { replace: true },
    );
  }, [range, urlRange, setSearchParams]);
  const [showAdvancedChart, setShowAdvancedChart] = useState(false);
  const timestep = range === 'MAX' ? null : RANGE_TO_STEP[range];
  const {
    timeseries,
    loading: loadingTs,
    error: tsError,
  } = useTimeseriesQuery(timestep, itemId);
  const { timeseries: recentTradesTimeseries, loading: loadingRecentTrades } =
    useTimeseriesQuery(RANGE_TO_STEP['1D'], itemId);
  const showHistory = range === 'MAX' && !!itemId;
  const isBuySell = showAdvancedChart && !showHistory;
  const {
    data: historyTimeseries,
    isLoading: loadingHistoryTs,
    error: historyError,
  } = useHistoryTimeseriesQuery(showHistory, String(itemId));

  function buildAreaData<T>(
    data: T[] | null | undefined,
    getTime: (ts: T) => UTCTimestamp,
    getValue: (ts: T) => number | null | undefined,
  ): AreaData<UTCTimestamp>[] {
    return (data ?? []).reduce<AreaData<UTCTimestamp>[]>((acc, ts) => {
      const value = getValue(ts);

      if (value != null) {
        acc.push({
          time: getTime(ts),
          value,
        });
      }

      return acc;
    }, []);
  }

  const data = useMemo(
    () =>
      buildAreaData(
        timeseries,
        (ts) => ts.timestamp,
        (ts) =>
          showAdvancedChart
            ? ts.avgHighPrice
            : (ts.avgHighPrice ?? ts.avgLowPrice),
      ),
    [showAdvancedChart, timeseries],
  );

  const sellData = useMemo(
    () =>
      buildAreaData(
        timeseries,
        (ts) => ts.timestamp,
        (ts) => ts.avgLowPrice,
      ),
    [timeseries],
  );

  const historyData = useMemo(
    () =>
      buildAreaData(
        historyTimeseries,
        (ts) => ts.timestamp,
        (ts) => ts.price,
      ),
    [historyTimeseries],
  );

  const highPriceVolumeData = useMemo<HistogramData<UTCTimestamp>[]>(
    () =>
      (timeseries ?? []).reduce<HistogramData<UTCTimestamp>[]>((acc, ts) => {
        if (ts.highPriceVolume > 0) {
          acc.push({
            time: ts.timestamp,
            value: ts.highPriceVolume,
          });
        }

        return acc;
      }, []),
    [timeseries],
  );

  const lowPriceVolumeData = useMemo<HistogramData<UTCTimestamp>[]>(
    () =>
      (timeseries ?? []).reduce<HistogramData<UTCTimestamp>[]>((acc, ts) => {
        if (ts.lowPriceVolume > 0) {
          acc.push({
            time: ts.timestamp,
            value: -ts.lowPriceVolume,
          });
        }

        return acc;
      }, []),
    [timeseries],
  );

  const totalVolumeData = useMemo<HistogramData<UTCTimestamp>[]>(
    () =>
      (timeseries ?? []).map((ts) => ({
        time: ts.timestamp,
        value: (ts.highPriceVolume ?? 0) + (ts.lowPriceVolume ?? 0),
      })),
    [timeseries],
  );

  const historyVolumeData = useMemo<HistogramData<UTCTimestamp>[]>(
    () =>
      (historyTimeseries ?? []).map((ts) => ({
        time: ts.timestamp,
        value: ts.volume ?? 0,
      })),
    [historyTimeseries],
  );

  const chartData = showHistory ? historyData : data;
  const isRangeLoading = showHistory ? loadingHistoryTs : loadingTs;
  const rangeError = showHistory ? historyError : tsError;
  const chartFailed = !!rangeError && !chartData.length;
  const displayed: TAChart | null =
    isRangeLoading || chartFailed ? null : { range, data: chartData };

  const rawPriceChangeSummary = useMemo(() => {
    if (!item) return null;

    const rangeSeries = getRangeFilteredSeries(chartData, range, (ts) =>
      Number(ts.time),
    );

    return getPriceChangeSummary(item, rangeSeries);
  }, [chartData, item, range]);

  const trend = isRangeLoading
    ? null
    : !rawPriceChangeSummary || rawPriceChangeSummary.valueChange === 0
      ? 'flat'
      : rawPriceChangeSummary.valueChange < 0
        ? 'down'
        : 'up';
  const [shownTrend, setShownTrend] = useState(trend);
  if (trend && trend !== shownTrend) setShownTrend(trend);

  const recentTrades = useMemo(() => {
    if (!recentTradesTimeseries) return [];

    const now = Math.floor(Date.now() / 1000);
    const last24Hours = now - 60 * 60 * 24;

    return recentTradesTimeseries
      .filter((ts) => ts.timestamp >= last24Hours)
      .slice(-10)
      .reverse();
  }, [recentTradesTimeseries]);

  const pressureTimeseries = useMemo(() => {
    if (showHistory) return [];

    return getRangeFilteredSeries(timeseries ?? [], range, (ts) =>
      Number(ts.timestamp),
    );
  }, [range, showHistory, timeseries]);

  useFavicon(buildIconUrl(item?.icon));

  useDocumentTitle(
    item?.name
      ? `${item.name} - ${formatCompactNumber(getMostRecentItemTrade(item).price)} gp | flipp.rs`
      : 'flipp.rs',
  );

  if (!item && loading) return <ItemSkeleton />;

  return (
    <>
      {item && (
        <div className={styles.itemContainer}>
          <ItemHeader
            item={item}
            range={range}
            currentPrice={getMostRecentItemTrade(item).price}
            latestTrade={getMostRecentItemTrade(item).timestamp}
            priceChangeSummary={rawPriceChangeSummary}
            loadingChange={isRangeLoading}
          />
          <div
            className={styles.chartStage}
            aria-live='polite'
          >
            {isRangeLoading && (
              <>
                <LoadingStatus>Loading price chart</LoadingStatus>
                <ChartSkeleton />
              </>
            )}
            <AnimatePresence
              initial={false}
              mode='wait'
            >
              {displayed && (
                <motion.div
                  key={`${itemId}-${displayed.range}-${isBuySell ? 'advanced' : 'basic'}`}
                  className={styles.chartLayer}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.2 }}
                >
                  <Chart
                    currentPrice={getMostRecentItemTrade(item).price}
                    range={displayed.range}
                    showAdvancedChart={isBuySell}
                    data={displayed.data}
                    sellData={sellData}
                    highVolume={highPriceVolumeData}
                    lowVolume={lowPriceVolumeData}
                    totalVolume={totalVolumeData}
                    historyData={historyData}
                    historyVolume={historyVolumeData}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className={styles.chartControls}>
            <TimeRangeMenu
              key={itemId}
              range={range}
              loading={isRangeLoading}
              onChange={setRange}
            />

            <button
              type='button'
              role='switch'
              aria-label='Buy / Sell chart'
              aria-checked={isBuySell}
              title={
                showHistory
                  ? 'MAX history only includes price'
                  : 'Show separate buy and sell prices'
              }
              className={styles.chartSwitch}
              data-trend={shownTrend ?? 'pending'}
              disabled={showHistory}
              onClick={() => setShowAdvancedChart((enabled) => !enabled)}
            >
              <span
                className={styles.switchTrack}
                aria-hidden='true'
              >
                <span className={styles.switchThumb}>
                  {isBuySell ? (
                    <TrendingUpDown size={16} />
                  ) : (
                    <motion.span
                      className={styles.switchIcon}
                      initial={false}
                      animate={{ scaleY: shownTrend === 'down' ? -1 : 1 }}
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 26 }
                      }
                    >
                      <TrendingUp size={16} />
                    </motion.span>
                  )}
                </span>
              </span>
            </button>
          </div>
          {!showHistory &&
            (loadingTs ? (
              <PressureSkeleton />
            ) : (
              pressureTimeseries.length > 0 && (
                <BuySellPressureBar timeseries={pressureTimeseries} />
              )
            ))}
          <ItemDetails item={item} />
          {(loadingRecentTrades || recentTrades.length > 0) && (
            <>
              <div className={styles.sectionTitle}>Recent trades</div>
              <RecentTradesTable
                timeseries={recentTrades}
                loading={loadingRecentTrades}
              />
            </>
          )}
        </div>
      )}
    </>
  );
};

export default Item;
