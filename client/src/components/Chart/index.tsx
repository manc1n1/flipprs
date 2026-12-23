import styles from './Chart.module.css';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import {
  AreaData,
  AreaSeries,
  ColorType,
  createChart,
  CrosshairMode,
  HistogramData,
  HistogramSeries,
  IChartApi,
  ISeriesApi,
  LastPriceAnimationMode,
  LineStyle,
  MouseEventParams,
  TickMarkType,
  Time,
  TrackingModeExitMode,
  UTCTimestamp,
  WhitespaceData,
} from 'lightweight-charts';
import {
  motion,
  useReducedMotion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';

import Glass from '@/components/Glass';
import { startGlass, type GlassLayer } from '@/components/Glass/refract';

import { OVERHANG, placeTooltip, type Side } from './placeTooltip';

import { browserLocale } from '@/utils/formatters';

import { RANGE_TO_SECONDS } from '@/constants';

import type { TTIME_RANGE_KEY } from '@/types/chart';

export interface IChartProps {
  currentPrice: number;
  range: TTIME_RANGE_KEY;
  showAdvancedChart: boolean;
  data: AreaData<UTCTimestamp>[];
  sellData: AreaData<UTCTimestamp>[];
  highVolume: HistogramData<UTCTimestamp>[];
  lowVolume: HistogramData<UTCTimestamp>[];
  totalVolume: HistogramData<UTCTimestamp>[];
  historyData: AreaData<UTCTimestamp>[];
  historyVolume: HistogramData<UTCTimestamp>[];
}

const HEAD_SPRING = { stiffness: 620, damping: 42, mass: 0.8 };
const TAIL_SPRING = { stiffness: 310, damping: 21, mass: 0.85 };
const POP_SPRING = { stiffness: 540, damping: 22, mass: 0.75 };

function getChartXAxis(range: Exclude<TTIME_RANGE_KEY, 'MAX'>): number {
  const seconds = RANGE_TO_SECONDS[range];
  const now = Math.floor(Date.now() / 1000);

  return now - seconds;
}

function timestampFormatter(timestamp: UTCTimestamp) {
  const date = new Date(timestamp * 1000);
  const isCurrentYear = date.getFullYear() === new Date().getFullYear();

  return date.toLocaleString(browserLocale, {
    year: isCurrentYear ? undefined : 'numeric',
    weekday: isCurrentYear ? 'short' : undefined,
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function splitTimestamp(timestamp: UTCTimestamp) {
  const date = new Date(timestamp * 1000);
  const isCurrentYear = date.getFullYear() === new Date().getFullYear();

  return {
    day: date.toLocaleDateString(browserLocale, {
      year: isCurrentYear ? undefined : 'numeric',
      weekday: isCurrentYear ? 'short' : undefined,
      month: 'short',
      day: 'numeric',
    }),
    time: date.toLocaleTimeString(browserLocale, {
      hour: 'numeric',
      minute: '2-digit',
    }),
  };
}

function formatNumber(value: number | undefined) {
  if (value == null || Number.isNaN(value)) return '-';

  return value.toLocaleString();
}

function getSeriesValue<T extends Time>(
  data: AreaData<T> | HistogramData<T> | WhitespaceData<T> | undefined,
) {
  if (!data || !('value' in data)) return undefined;

  return data.value;
}

export const Chart = ({
  currentPrice,
  range,
  showAdvancedChart,
  data,
  sellData,
  highVolume,
  lowVolume,
  totalVolume,
  historyData,
  historyVolume,
}: IChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLCanvasElement>(null);
  const tooltipContentRef = useRef<HTMLDivElement>(null);
  const tooltipSizeRef = useRef({ width: 1, height: 1 });
  const tooltipVisibleRef = useRef(false);

  const reduced = useReducedMotion();
  const anchorX = useMotionValue(0);
  const slideX = useSpring(0, HEAD_SPRING);
  const headX = useTransform(() => {
    const x = anchorX.get() + slideX.get();
    // Sliding can overshoot, which must not widen the page.
    const chartWidth = containerRef.current?.clientWidth ?? 0;
    const { width } = tooltipSizeRef.current;
    return Math.min(x, Math.max(anchorX.get(), chartWidth + OVERHANG - width));
  });
  const headY = useSpring(0, HEAD_SPRING);
  const tailX = useSpring(headX, TAIL_SPRING);
  const tailY = useSpring(headY, TAIL_SPRING);
  const pop = useSpring(1, POP_SPRING);
  const lensTransform = useTransform(() => {
    if (reduced) return 'none';
    const { width, height } = tooltipSizeRef.current;
    const goo = (lag: number, size: number) =>
      Math.tanh((lag / size) * 1.25) * 0.95 * 0.4;
    const gx = goo(headX.get() - tailX.get(), width);
    const gy = goo(headY.get() - tailY.get(), height);
    const chartWidth = containerRef.current?.clientWidth ?? 0;
    const left = headX.get();
    // Don't trail past the chart, which could make the page scroll sideways.
    const room = gx > 0 ? left : chartWidth - left - width;
    const stretchX = Math.min(Math.abs(gx), Math.max(0, room) / width);
    const scaleX = 1 + stretchX - Math.abs(gy) * 0.22;
    const scaleY = 1 + Math.abs(gy) - Math.abs(gx) * 0.22;
    const shiftX = (-Math.sign(gx) * stretchX * width) / 2;
    return `translate(${shiftX}px, ${(-gy * height) / 2}px) scale(${scaleX}, ${scaleY})`;
  });

  const seriesRef = useRef<ISeriesApi<
    'Area',
    Time,
    AreaData<Time> | WhitespaceData<Time>
  > | null>(null);

  const sellSeriesRef =
    useRef<ISeriesApi<'Area', Time, AreaData<Time> | WhitespaceData<Time>>>(
      null,
    );

  const hiVolRef =
    useRef<
      ISeriesApi<'Histogram', Time, HistogramData<Time> | WhitespaceData<Time>>
    >(null);

  const lowVolRef =
    useRef<
      ISeriesApi<'Histogram', Time, HistogramData<Time> | WhitespaceData<Time>>
    >(null);

  const totalVolRef =
    useRef<
      ISeriesApi<'Histogram', Time, HistogramData<Time> | WhitespaceData<Time>>
    >(null);

  const itemPriceLineRef = useRef<ReturnType<
    ISeriesApi<'Area'>['createPriceLine']
  > | null>(null);

  const timeseries = useMemo(() => {
    if (!data?.length || range === 'MAX') return [];

    const from = getChartXAxis(range);

    return data.filter((ts) => ts.time >= from);
  }, [data, range]);

  const historyTimeseries = useMemo(() => {
    if (!historyData?.length) return [];

    return historyData.map((ts) => ({
      ...ts,
      time: Math.floor(ts.time / 1000) as UTCTimestamp,
    }));
  }, [historyData]);

  const historyVolumeSeries = useMemo(() => {
    if (!historyVolume?.length) return [];

    return historyVolume.map((ts) => ({
      ...ts,
      time: Math.floor(ts.time / 1000) as UTCTimestamp,
    }));
  }, [historyVolume]);

  const activeSeries = useMemo(
    () => (range === 'MAX' ? historyTimeseries : timeseries),
    [historyTimeseries, range, timeseries],
  );

  const hasData = activeSeries.length > 0;
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    if (!hasData) {
      setShakeKey((k) => k + 1);
    }
  }, [hasData]);

  useEffect(() => {
    if (!containerRef.current || chartRef.current) return;

    const container = containerRef.current;
    const styles = getComputedStyle(container);

    const chart = createChart(container, {
      hoveredSeriesOnTop: false,
      layout: {
        background: {
          type: ColorType.Solid,
          color: styles.getPropertyValue('--bg-color').trim(),
        },
        textColor: styles.getPropertyValue('--text-color').trim(),
        fontFamily: 'runescape-bold',
        fontSize: 12,
      },
      localization: {
        locale: browserLocale,
        timeFormatter: timestampFormatter,
      },
      grid: { vertLines: { visible: false }, horzLines: { visible: false } },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.15, bottom: 0.15 },
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        tickMarkFormatter: (
          timestamp: UTCTimestamp,
          tickMarkType: TickMarkType,
          locale: string = browserLocale,
        ) => {
          const date = new Date(timestamp * 1000);
          const isCurrentYear = date.getFullYear() === new Date().getFullYear();

          if (isCurrentYear) {
            switch (tickMarkType) {
              case TickMarkType.Month:
                return date.toLocaleString(locale, { month: 'short' });
              case TickMarkType.DayOfMonth:
                return date.getDate().toString();
              case TickMarkType.Time:
              case TickMarkType.TimeWithSeconds:
                return date.toLocaleTimeString(locale, {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                });
              default:
                return '';
            }
          }

          switch (tickMarkType) {
            case TickMarkType.Year:
              return date.getFullYear().toString();
            case TickMarkType.Month:
              return date.toLocaleString(locale, { month: 'short' });
            case TickMarkType.DayOfMonth:
              return date.toLocaleDateString(locale, {
                month: 'short',
                day: 'numeric',
              });
            default:
              return '';
          }
        },
      },
      crosshair: {
        mode: CrosshairMode.Magnet,
        vertLine: {
          visible: true,
          labelVisible: false,
          style: LineStyle.LargeDashed,
          color: styles.getPropertyValue('--crosshair').trim(),
          labelBackgroundColor: styles.getPropertyValue('--label-color').trim(),
        },
        horzLine: {
          visible: false,
          labelVisible: false,
          style: LineStyle.LargeDashed,
          color: styles.getPropertyValue('--crosshair').trim(),
          labelBackgroundColor: styles.getPropertyValue('--label-color').trim(),
        },
      },
      trackingMode: { exitMode: TrackingModeExitMode.OnTouchEnd },
      handleScroll: {
        mouseWheel: false,
        pressedMouseMove: false,
        vertTouchDrag: false,
        horzTouchDrag: false,
      },
      handleScale: {
        mouseWheel: false,
        axisPressedMouseMove: { time: false, price: false },
        axisDoubleClickReset: { time: false, price: false },
        pinch: false,
      },
      width: container.clientWidth,
      height: 300,
    });

    const sellSeries = chart.addSeries(AreaSeries, {
      lineWidth: 1,
      lastValueVisible: false,
      priceLineVisible: false,
      lastPriceAnimation: LastPriceAnimationMode.Continuous,
      priceFormat: { type: 'volume', precision: 2, minMove: 0.1 },
      crosshairMarkerRadius: 4,
      crosshairMarkerBorderWidth: 2,
    });

    const series = chart.addSeries(AreaSeries, {
      lineWidth: 1,
      lastValueVisible: false,
      priceLineVisible: false,
      lastPriceAnimation: LastPriceAnimationMode.Continuous,
      priceFormat: { type: 'volume', precision: 2, minMove: 0.1 },
      crosshairMarkerRadius: 4,
      crosshairMarkerBorderWidth: 2,
    });

    const hiVolSeries = chart.addSeries(HistogramSeries, {
      lastValueVisible: false,
      priceLineVisible: false,
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: 'high-volume',
    });

    const lowVolSeries = chart.addSeries(HistogramSeries, {
      lastValueVisible: false,
      priceLineVisible: false,
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: 'low-volume',
    });

    const totalVolSeries = chart.addSeries(HistogramSeries, {
      lastValueVisible: false,
      priceLineVisible: false,
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: 'total-volume',
    });

    hiVolSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.9,
        bottom: 0.05,
      },
    });

    lowVolSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.95,
        bottom: 0,
      },
    });

    totalVolSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.85,
        bottom: 0,
      },
    });

    chartRef.current = chart;
    seriesRef.current = series;
    sellSeriesRef.current = sellSeries;
    hiVolRef.current = hiVolSeries;
    lowVolRef.current = lowVolSeries;
    totalVolRef.current = totalVolSeries;

    return () => {
      chart.remove();

      chartRef.current = null;
      seriesRef.current = null;
      sellSeriesRef.current = null;
      hiVolRef.current = null;
      lowVolRef.current = null;
      totalVolRef.current = null;
      itemPriceLineRef.current = null;
    };
  }, [hasData]);

  useEffect(() => {
    const container = containerRef.current;
    const chart = chartRef.current;
    const series = seriesRef.current;
    const sellSeries = sellSeriesRef.current;
    const hiVolSeries = hiVolRef.current;
    const lowVolSeries = lowVolRef.current;
    const totalVolSeries = totalVolRef.current;

    if (!container || !chart || !series) return;

    if (!hasData) {
      series.setData([]);
      sellSeries?.setData([]);
      hiVolSeries?.setData([]);
      lowVolSeries?.setData([]);
      totalVolSeries?.setData([]);

      if (itemPriceLineRef.current) {
        series.removePriceLine(itemPriceLineRef.current);
        itemPriceLineRef.current = null;
      }

      return;
    }

    series.setData(activeSeries);

    if (totalVolSeries) {
      if (range === 'MAX') {
        totalVolSeries.setData(historyVolumeSeries);
      } else if (!showAdvancedChart) {
        const from = getChartXAxis(range);

        const filteredTotalVolume = totalVolume.filter((ts) => ts.time >= from);

        totalVolSeries.setData(filteredTotalVolume);
      } else {
        totalVolSeries.setData([]);
      }
    }

    if (sellSeries && hiVolSeries && lowVolSeries) {
      if (showAdvancedChart && range !== 'MAX') {
        const from = getChartXAxis(range);

        const filteredSellData = sellData.filter((ts) => ts.time >= from);
        const filteredHighVolume = highVolume.filter((ts) => ts.time >= from);
        const filteredLowVolume = lowVolume.filter((ts) => ts.time >= from);

        sellSeries.setData(filteredSellData);
        hiVolSeries.setData(filteredHighVolume);
        lowVolSeries.setData(filteredLowVolume);
      } else {
        sellSeries.setData([]);
        hiVolSeries.setData([]);
        lowVolSeries.setData([]);
      }
    }

    const themeMedia = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const styles = getComputedStyle(container);

      const oldestBuy = activeSeries[0].value;

      const trend =
        currentPrice > oldestBuy
          ? 'bull'
          : currentPrice < oldestBuy
            ? 'bear'
            : 'neutral';

      const priceLineColor =
        trend === 'bull'
          ? '--line-green'
          : trend === 'bear'
            ? '--line-red'
            : '--line-color';

      const buyLineColor =
        showAdvancedChart && range !== 'MAX'
          ? '--line-green'
          : trend === 'bull'
            ? '--line-green'
            : trend === 'bear'
              ? '--line-red'
              : '--line-color';

      const buyTopColor =
        showAdvancedChart && range !== 'MAX'
          ? '--bottom'
          : trend === 'bull'
            ? '--top-green'
            : trend === 'bear'
              ? '--top-red'
              : '--top';

      const buyBottomColor =
        showAdvancedChart && range !== 'MAX'
          ? '--bottom'
          : trend === 'bull'
            ? '--bottom-green'
            : trend === 'bear'
              ? '--bottom-red'
              : '--bottom';

      chart.applyOptions({
        layout: {
          background: {
            type: ColorType.Solid,
            color: styles.getPropertyValue('--bg-color').trim(),
          },
          textColor: styles.getPropertyValue('--text-color').trim(),
        },
        crosshair: {
          vertLine: {
            color: styles.getPropertyValue('--crosshair').trim(),
            labelBackgroundColor: styles
              .getPropertyValue('--label-color')
              .trim(),
          },
          horzLine: {
            color: styles.getPropertyValue('--crosshair').trim(),
            labelBackgroundColor: styles
              .getPropertyValue('--label-color')
              .trim(),
          },
        },
      });

      series.applyOptions({
        lineColor: styles.getPropertyValue(buyLineColor).trim(),
        topColor: styles.getPropertyValue(buyTopColor).trim(),
        bottomColor: styles.getPropertyValue(buyBottomColor).trim(),
        crosshairMarkerBackgroundColor: styles
          .getPropertyValue(buyLineColor)
          .trim(),
        crosshairMarkerBorderColor: styles
          .getPropertyValue(showAdvancedChart ? '--top-green' : buyTopColor)
          .trim(),
      });

      if (sellSeries) {
        sellSeries.applyOptions({
          lineColor: styles.getPropertyValue('--line-red').trim(),
          topColor: styles.getPropertyValue('--bottom').trim(),
          bottomColor: styles.getPropertyValue('--bottom').trim(),
          crosshairMarkerBackgroundColor: styles
            .getPropertyValue('--line-red')
            .trim(),
          crosshairMarkerBorderColor: styles
            .getPropertyValue('--top-red')
            .trim(),
        });
      }

      if (hiVolSeries) {
        hiVolSeries.applyOptions({
          color: styles.getPropertyValue('--line-green').trim(),
        });
      }

      if (lowVolSeries) {
        lowVolSeries.applyOptions({
          color: styles.getPropertyValue('--line-red').trim(),
        });
      }

      if (totalVolSeries) {
        totalVolSeries.applyOptions({
          color: styles.getPropertyValue(priceLineColor).trim(),
        });
      }

      if (itemPriceLineRef.current) {
        series.removePriceLine(itemPriceLineRef.current);
        itemPriceLineRef.current = null;
      }

      itemPriceLineRef.current = series.createPriceLine({
        price: currentPrice,
        color: styles.getPropertyValue(priceLineColor).trim(),
      });
    };

    themeMedia.addEventListener('change', applyTheme);
    applyTheme();

    if (range === 'MAX') {
      chart.timeScale().applyOptions({
        minBarSpacing: 0.1,
      });
    }

    chart.timeScale().fitContent();
    chart.timeScale().applyOptions({
      rightOffset: 5,
      fixLeftEdge: true,
    });

    return () => {
      if (itemPriceLineRef.current) {
        series.removePriceLine(itemPriceLineRef.current);
        itemPriceLineRef.current = null;
      }

      themeMedia.removeEventListener('change', applyTheme);
    };
  }, [
    activeSeries,
    currentPrice,
    hasData,
    highVolume,
    historyVolumeSeries,
    lowVolume,
    range,
    sellData,
    showAdvancedChart,
    totalVolume,
  ]);

  useEffect(() => {
    const container = containerRef.current;
    const chart = chartRef.current;
    const tooltip = tooltipRef.current;
    const content = tooltipContentRef.current;
    const lens = lensRef.current;

    const buySeries = seriesRef.current;
    const sellSeries = sellSeriesRef.current;
    const hiVolSeries = hiVolRef.current;
    const lowVolSeries = lowVolRef.current;
    const totalVolSeries = totalVolRef.current;

    if (!container || !chart || !tooltip || !content || !lens || !buySeries)
      return;

    const chartElement = chart.chartElement();
    let side: Side | null = null;
    let pointer = { x: 0, y: 0 };
    let stopGlass = () => {};

    const layers: GlassLayer[] = [
      {
        paint: (context) => {
          for (const layer of chartElement.querySelectorAll('canvas')) {
            if (!layer.width || !layer.height) continue;
            const { left, top, width, height } = layer.getBoundingClientRect();
            context.drawImage(layer, left, top, width, height);
          }
        },
        bend: ({ width, height }) => {
          const bend = Math.min(10, Math.min(width, height) * 0.09);
          return { x: bend, y: bend };
        },
      },
    ];

    const handleCrosshairMove = (param: MouseEventParams<Time>) => {
      if (
        !param.time ||
        !param.point ||
        param.point.x < 0 ||
        param.point.y < 0 ||
        param.point.x > container.clientWidth ||
        param.point.y > container.clientHeight
      ) {
        tooltip.style.display = 'none';
        container.style.cursor = '';
        tooltipVisibleRef.current = false;
        stopGlass();
        return;
      }

      const buyPoint = param.seriesData.get(buySeries);
      const sellPoint = sellSeries
        ? param.seriesData.get(sellSeries)
        : undefined;
      const highVolumePoint = hiVolSeries
        ? param.seriesData.get(hiVolSeries)
        : undefined;
      const lowVolumePoint = lowVolSeries
        ? param.seriesData.get(lowVolSeries)
        : undefined;
      const totalVolumePoint = totalVolSeries
        ? param.seriesData.get(totalVolSeries)
        : undefined;

      const buyPrice = getSeriesValue(buyPoint);
      const sellPrice = getSeriesValue(sellPoint);
      const buyVolume = getSeriesValue(highVolumePoint);
      const sellVolume = getSeriesValue(lowVolumePoint);
      const totalVol = getSeriesValue(totalVolumePoint);

      const { day, time } = splitTimestamp(param.time as UTCTimestamp);

      content.innerHTML = `
      <div class="${styles.tooltipDate}">
        <span>${day}</span>
        <span>${time}</span>
      </div>

      <div class="${styles.tooltipRow}">
        <span>
          ${showAdvancedChart && range !== 'MAX' ? `Buy<span class="${styles.wide}"> price</span>` : `Price`}
        </span>
        <strong>${formatNumber(buyPrice)}</strong>
      </div>

      ${
        showAdvancedChart && range !== 'MAX'
          ? `
            <div class="${styles.tooltipRow}">
              <span>Sell<span class="${styles.wide}"> price</span></span>
              <strong>${formatNumber(sellPrice)}</strong>
            </div>

            <div class="${styles.tooltipRow}">
              <span>Buy vol<span class="${styles.wide}">ume</span></span>
              <strong>${(buyVolume ?? 0 > 0) ? formatNumber(buyVolume ?? 0) : '-'}</strong>
            </div>

            <div class="${styles.tooltipRow}">
              <span>Sell vol<span class="${styles.wide}">ume</span></span>
              <strong>${(sellVolume ?? 0 > 0) ? formatNumber(Math.abs(sellVolume ?? 0)) : '-'}</strong>
            </div>
          `
          : `
            <div class="${styles.tooltipRow}">
              <span>Volume</span>
              <strong>${formatNumber(totalVol)}</strong>
            </div>
          `
      }
    `;

      tooltip.style.display = 'block';
      container.style.cursor = 'none';

      const tooltipWidth = tooltip.offsetWidth;
      const tooltipHeight = tooltip.offsetHeight;
      tooltipSizeRef.current = { width: tooltipWidth, height: tooltipHeight };

      if (param.sourceEvent) {
        pointer = { x: param.sourceEvent.localX, y: param.sourceEvent.localY };
      } else if (!tooltipVisibleRef.current) {
        pointer = param.point;
      }

      const { left, top, ...placement } = placeTooltip({
        pointer,
        crosshair: chart.timeScale().timeToCoordinate(param.time) ?? pointer.x,
        plot: {
          width: chart.timeScale().width(),
          height: chart.paneSize().height,
        },
        chartWidth: container.clientWidth,
        size: tooltipSizeRef.current,
        side: tooltipVisibleRef.current ? side : null,
        touch: window.matchMedia('(pointer: coarse)').matches,
      });
      const switched = side !== placement.side;
      side = placement.side;

      if (!tooltipVisibleRef.current || reduced) {
        anchorX.jump(left);
        slideX.jump(0);
        headY.jump(top);
        tailX.jump(left);
        tailY.jump(top);
        if (!tooltipVisibleRef.current && !reduced) {
          pop.jump(0.85);
          pop.set(1);
        }
      } else {
        if (switched) {
          slideX.jump(headX.get() - left);
          slideX.set(0);
        }
        anchorX.set(left);
        headY.set(top);
      }
      if (!tooltipVisibleRef.current) stopGlass = startGlass(lens, layers);
      tooltipVisibleRef.current = true;
    };

    chart.subscribeCrosshairMove(handleCrosshairMove);

    return () => {
      chart.unsubscribeCrosshairMove(handleCrosshairMove);
      stopGlass();
      container.style.cursor = '';
      tooltipVisibleRef.current = false;
    };
  }, [
    hasData,
    range,
    showAdvancedChart,
    reduced,
    anchorX,
    slideX,
    headX,
    headY,
    tailX,
    tailY,
    pop,
  ]);

  useEffect(() => {
    const handleResize = () => {
      const container = containerRef.current;
      const chart = chartRef.current;

      if (!chart || !container) return;

      chart.resize(container.clientWidth, 300);
      chart.timeScale().fitContent();
    };

    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!hasData) {
    return (
      <motion.div
        key={shakeKey}
        className={styles.emptyChart}
        initial={{ x: 0, scale: 1 }}
        animate={{
          x: [0, -12, 10, -8, 6, -4, 2, 0],
          scale: [1, 1.02, 1],
        }}
        transition={{
          x: { type: 'tween', duration: 0.55, ease: 'easeOut' },
          scale: { type: 'tween', duration: 0.35, ease: 'easeOut' },
        }}
      >
        <CircleAlert size={20} />
        No data for this time period
      </motion.div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={styles.chart}
    >
      <motion.div
        ref={tooltipRef}
        className={styles.tooltip}
        style={{ x: headX, y: headY, scale: pop }}
      >
        <Glass
          canvas={lensRef}
          className={styles.tooltipLens}
          style={{ transform: lensTransform }}
        />
        <div
          ref={tooltipContentRef}
          className={styles.tooltipContent}
        />
      </motion.div>
    </div>
  );
};
