import path from 'node:path';

import { Resvg } from '@resvg/resvg-js';

import { getItemById } from '@/services/items.service';
import { getOrRefreshTimeseries } from '@/services/timeseries.service';
import { getHistoryTimeseriesById } from '@/services/history.service';

import { logger } from '@/utils/logger';

import type { IItem } from '@/types/item';
import type { TTimestep } from '@/types/timeseries';

export type TShareRange = '1D' | '1W' | '1M' | '6M' | '1Y' | 'MAX';

export const SHARE_RANGES: TShareRange[] = [
  '1D',
  '1W',
  '1M',
  '6M',
  '1Y',
  'MAX',
];

const RANGE_TO_STEP: Record<Exclude<TShareRange, 'MAX'>, TTimestep> = {
  '1D': '5m',
  '1W': '1h',
  '1M': '6h',
  '6M': '24h',
  '1Y': '24h',
};

const DAY = 24 * 60 * 60;

const RANGE_TO_SECONDS: Record<Exclude<TShareRange, 'MAX'>, number> = {
  '1D': DAY,
  '1W': 7 * DAY,
  '1M': 30 * DAY,
  '6M': 180 * DAY,
  '1Y': 365 * DAY,
};

const WIKI_IMAGE_BASE = 'https://oldschool.runescape.wiki/images/';

const FONT_FILE = path.resolve(__dirname, '../../assets/fonts/runescape.ttf');
const FONT_FAMILY = 'RuneScape';
const SMALL_FONT_FILE = path.resolve(
  __dirname,
  '../../assets/fonts/runescape_small.ttf',
);
const SMALL_FONT_FAMILY = 'RuneScape Small';
const CURRENCY_TEXT = 'GP';
const CURRENCY_OPACITY = 0.8;

const WIDTH = 1200;
const HEIGHT = 630;

export type TShareTheme = 'light' | 'dark';

export const THEMES: Record<
  TShareTheme,
  { bg: string; text: string; green: string; red: string }
> = {
  dark: {
    bg: '#1e1e2e',
    text: '#cdd6f4',
    green: '#a6e3a1',
    red: '#f38ba8',
  },
  light: {
    bg: '#eff1f5',
    text: '#4c4f69',
    green: '#40a02b',
    red: '#d20f39',
  },
};

export function parseShareTheme(value: unknown): TShareTheme {
  return value === 'light' ? 'light' : 'dark';
}

export function getTrendColor(
  theme: TShareTheme,
  valueChange: number | null,
): string {
  const colors = THEMES[theme];

  if (valueChange == null || valueChange === 0) return colors.text;

  return valueChange > 0 ? colors.green : colors.red;
}

export function parseShareRange(value: unknown): TShareRange {
  const upper = typeof value === 'string' ? value.toUpperCase() : '';

  return SHARE_RANGES.includes(upper as TShareRange)
    ? (upper as TShareRange)
    : '1D';
}

type TPoint = { time: number; value: number };

export interface IShareSnapshot {
  item: IItem;
  range: TShareRange;
  currentPrice: number;
  valueChange: number | null;
  percentChange: number | null;
  series: TPoint[];
}

function getMostRecentPrice(item: IItem): number {
  return (item.highTime ?? 0) >= (item.lowTime ?? 0) ? item.high : item.low;
}

function toSeconds(timestamp: number): number {
  return timestamp > 1e12 ? Math.floor(timestamp / 1000) : timestamp;
}

async function getRangeSeries(
  id: number,
  range: TShareRange,
): Promise<TPoint[]> {
  if (range === 'MAX') {
    const history = await getHistoryTimeseriesById(id);

    return history
      .map((p) => ({
        time: toSeconds(Number(p.timestamp)),
        value: Number(p.price),
      }))
      .filter((p) => Number.isFinite(p.value));
  }

  const timeseries = await getOrRefreshTimeseries(id, RANGE_TO_STEP[range]);
  const from = Math.floor(Date.now() / 1000) - RANGE_TO_SECONDS[range];

  return timeseries.reduce<TPoint[]>((acc, p) => {
    const time = Number(p.timestamp);
    const value = p.avgHighPrice ?? p.avgLowPrice;

    if (value != null && time >= from) {
      acc.push({ time, value: Number(value) });
    }

    return acc;
  }, []);
}

export async function getShareSnapshot(
  id: number,
  range: TShareRange,
): Promise<IShareSnapshot> {
  const item = await getItemById(id);
  const currentPrice = getMostRecentPrice(item);

  let series: TPoint[] = [];

  try {
    series = await getRangeSeries(id, range);
  } catch (error) {
    logger.error('Failed to load share series', { id, range, error });
  }

  const oldest = series[0]?.value;
  const hasChange = oldest != null && oldest !== 0 && currentPrice != null;
  const valueChange = hasChange ? currentPrice - oldest : null;
  const percentChange =
    hasChange && valueChange != null ? (valueChange / oldest) * 100 : null;

  if (series.length && currentPrice != null) {
    series = [
      ...series,
      { time: Math.floor(Date.now() / 1000), value: currentPrice },
    ];
  }

  return { item, range, currentPrice, valueChange, percentChange, series };
}

export function formatPrice(value: number): string {
  return `${Math.round(value).toLocaleString('en-US')} gp`;
}

export function formatNumber(value: number): string {
  return Math.round(value).toLocaleString('en-US');
}

export function formatSigned(value: number): string {
  return Math.round(value).toLocaleString('en-US', { signDisplay: 'always' });
}

export function formatPercent(value: number): string {
  const formatted = Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 2,
  }).format(value);

  return `${value > 0 ? '+' : ''}${formatted}%`;
}

export function describeSnapshot(snapshot: IShareSnapshot): string {
  const price = formatPrice(snapshot.currentPrice);

  if (snapshot.valueChange == null || snapshot.percentChange == null) {
    return `${price} · Real-time Grand Exchange prices on flipp.rs`;
  }

  return `${price} · ${formatSigned(snapshot.valueChange)} (${formatPercent(
    snapshot.percentChange,
  )}) ${snapshot.range} · Real-time Grand Exchange prices on flipp.rs`;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const iconCache = new Map<string, string | null>();

async function fetchIconDataUri(icon: string | null): Promise<string | null> {
  if (!icon) return null;
  if (iconCache.has(icon)) return iconCache.get(icon) ?? null;

  try {
    const response = await fetch(`${WIKI_IMAGE_BASE}${encodeURI(icon)}`, {
      headers: { 'User-Agent': 'flipprs/1.0' },
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) throw new Error(`Icon ${response.status}`);

    const type = response.headers.get('content-type') ?? 'image/png';
    const buffer = Buffer.from(await response.arrayBuffer());
    const uri = `data:${type};base64,${buffer.toString('base64')}`;

    if (iconCache.size > 500) iconCache.clear();
    iconCache.set(icon, uri);

    return uri;
  } catch (error) {
    logger.warn('Failed to fetch item icon', { icon, error });
    return null;
  }
}

function buildChartPaths(
  series: TPoint[],
  box: { x: number; y: number; width: number; height: number },
): { line: string; area: string } | null {
  if (series.length < 2) return null;

  const times = series.map((p) => p.time);
  const values = series.map((p) => p.value);
  const minT = Math.min(...times);
  const maxT = Math.max(...times);
  let minV = Math.min(...values);
  let maxV = Math.max(...values);

  if (minV === maxV) {
    minV -= 1;
    maxV += 1;
  }

  const spanT = maxT - minT || 1;
  const spanV = maxV - minV;

  const coords = series.map((p) => {
    const x = box.x + ((p.time - minT) / spanT) * box.width;
    const y = box.y + (1 - (p.value - minV) / spanV) * box.height;

    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const line = `M${coords.join(' L')}`;
  const bottom = box.y + box.height;
  const area = `${line} L${(box.x + box.width).toFixed(1)},${bottom} L${box.x},${bottom} Z`;

  return { line, area };
}

const FONT_OPTIONS = {
  fontFiles: [FONT_FILE, SMALL_FONT_FILE],
  loadSystemFonts: false,
  defaultFontFamily: FONT_FAMILY,
};

const measureCache = new Map<string, TTextMetrics>();

type TTextMetrics = {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
};

function measureText(
  text: string,
  size: number,
  family: string = FONT_FAMILY,
): TTextMetrics {
  const key = `${family}:${size}:${text}`;
  const cached = measureCache.get(key);
  if (cached) return cached;

  const originX = 10;
  const baseline = size * 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size * text.length + 40}" height="${size * 3}"><text x="${originX}" y="${baseline}" font-family="${family}" font-size="${size}">${escapeXml(text)}</text></svg>`;
  const box = new Resvg(svg, { font: FONT_OPTIONS }).innerBBox();

  const metrics: TTextMetrics = box
    ? {
        left: box.x - originX,
        right: box.x + box.width - originX,
        top: box.y - baseline,
        bottom: box.y + box.height - baseline,
        width: box.width,
      }
    : {
        left: 0,
        right: text.length * size * 0.5,
        top: -size * 0.7,
        bottom: 0,
        width: text.length * size * 0.5,
      };

  if (measureCache.size > 2000) measureCache.clear();
  measureCache.set(key, metrics);

  return metrics;
}

function currencyLabel(
  numberRight: number,
  numberBaseline: number,
  numberSize: number,
  labelSize: number,
  fill: string,
  numberFamily: string = FONT_FAMILY,
): string {
  const digit = measureText('0', numberSize, numberFamily);
  const label = measureText(CURRENCY_TEXT, labelSize, SMALL_FONT_FAMILY);
  const center = numberBaseline + (digit.top + digit.bottom) / 2;
  const baseline = center - (label.top + label.bottom) / 2;
  const x = numberRight + labelSize * 0.3 - label.left;

  return `<text x="${x}" y="${baseline}" font-family="${SMALL_FONT_FAMILY}" font-size="${labelSize}" fill="${fill}" fill-opacity="${CURRENCY_OPACITY}">${CURRENCY_TEXT}</text>`;
}

function fitFontSize(text: string, maxWidth: number, maxSize: number) {
  const estimate = maxWidth / (text.length * 0.5);

  return Math.max(28, Math.min(maxSize, Math.floor(estimate)));
}

export async function renderShareImage(
  snapshot: IShareSnapshot,
  theme: TShareTheme = 'dark',
): Promise<Buffer> {
  const { item, range, currentPrice, valueChange, percentChange, series } =
    snapshot;

  const COLORS = THEMES[theme];
  const trendColor = getTrendColor(theme, valueChange);

  const icon = await fetchIconDataUri(item.icon);
  const name = escapeXml(item.name);
  const nameX = icon ? 164 : 60;
  const nameSize = fitFontSize(item.name, WIDTH - nameX - 260, 72);

  const chart = buildChartPaths(series, {
    x: 0,
    y: 360,
    width: WIDTH,
    height: HEIGHT - 360 - 24,
  });

  const changeText =
    valueChange != null && percentChange != null
      ? formatSigned(valueChange)
      : null;
  const percentText =
    percentChange != null ? formatPercent(percentChange) : null;
  const rangeText = escapeXml(range);

  const ROW_X = 60;
  const ROW_BASELINE = 322;
  const CHANGE_SIZE = 48;
  const CHANGE_CURRENCY_SIZE = 32;
  const CHIP_SIZE = 40;
  const GAP = 24;
  const CHIP_PAD_X = 16;
  const CHIP_PAD_Y = 12;

  const PRICE_X = 60;
  const PRICE_BASELINE = 250;
  const PRICE_SIZE = 104;
  const PRICE_CURRENCY_SIZE = 56;
  const priceText = formatNumber(currentPrice);
  const price = measureText(priceText, PRICE_SIZE);

  const changeDigit = measureText('0', CHANGE_SIZE, SMALL_FONT_FAMILY);
  const rowCenter = ROW_BASELINE + (changeDigit.top + changeDigit.bottom) / 2;
  const chipDigit = measureText('0', CHIP_SIZE, SMALL_FONT_FAMILY);
  const chipBaseline = rowCenter - (chipDigit.top + chipDigit.bottom) / 2;

  let row: string;

  if (changeText && percentText) {
    const change = measureText(changeText, CHANGE_SIZE, SMALL_FONT_FAMILY);
    const changeCurrency = measureText(
      CURRENCY_TEXT,
      CHANGE_CURRENCY_SIZE,
      SMALL_FONT_FAMILY,
    );
    const changeRight =
      ROW_X + change.right + CHANGE_CURRENCY_SIZE * 0.3 + changeCurrency.width;
    const percent = measureText(percentText, CHIP_SIZE, SMALL_FONT_FAMILY);
    const chipX = changeRight + GAP;
    const chipWidth = percent.width + CHIP_PAD_X * 2;
    const chipHeight = chipDigit.bottom - chipDigit.top + CHIP_PAD_Y * 2;
    const chipY = rowCenter - chipHeight / 2;

    row = `<text x="${ROW_X}" y="${ROW_BASELINE}" font-family="${SMALL_FONT_FAMILY}" font-size="${CHANGE_SIZE}" fill="${trendColor}">${escapeXml(changeText)}</text>
  ${currencyLabel(ROW_X + change.right, ROW_BASELINE, CHANGE_SIZE, CHANGE_CURRENCY_SIZE, COLORS.text, SMALL_FONT_FAMILY)}
  <rect x="${chipX}" y="${chipY}" width="${chipWidth}" height="${chipHeight}" rx="11" fill="${trendColor}" fill-opacity="0.1" stroke="${trendColor}" stroke-opacity="0.5" stroke-width="2"/>
  <text x="${chipX + CHIP_PAD_X - percent.left}" y="${chipBaseline}" font-family="${SMALL_FONT_FAMILY}" font-size="${CHIP_SIZE}" fill="${trendColor}">${escapeXml(percentText)}</text>
  <text x="${chipX + chipWidth + GAP}" y="${chipBaseline}" font-family="${SMALL_FONT_FAMILY}" font-size="${CHIP_SIZE}" fill="${COLORS.text}" fill-opacity="0.6">${rangeText}</text>`;
  } else {
    row = `<text x="${ROW_X}" y="${chipBaseline}" font-family="${SMALL_FONT_FAMILY}" font-size="${CHIP_SIZE}" fill="${COLORS.text}" fill-opacity="0.6">${rangeText}</text>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${trendColor}" stop-opacity="0.45"/>
      <stop offset="1" stop-color="${trendColor}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="${COLORS.bg}"/>
  ${
    icon
      ? `<image href="${icon}" x="60" y="56" width="80" height="80" preserveAspectRatio="xMidYMid meet" image-rendering="optimizeSpeed"/>`
      : ''
  }
  <text x="${nameX}" y="${96 + nameSize * 0.35}" font-family="${FONT_FAMILY}" font-size="${nameSize}" fill="${COLORS.text}">${name}</text>
  <text x="${WIDTH - 60}" y="80" text-anchor="end" font-family="${FONT_FAMILY}" font-size="40" fill="${COLORS.text}">flipp.rs</text>
  <text x="${PRICE_X}" y="${PRICE_BASELINE}" font-family="${FONT_FAMILY}" font-size="${PRICE_SIZE}" fill="${COLORS.text}">${escapeXml(priceText)}</text>
  ${currencyLabel(PRICE_X + price.right, PRICE_BASELINE, PRICE_SIZE, PRICE_CURRENCY_SIZE, COLORS.text)}
  ${row}
  ${
    chart
      ? `<path d="${chart.area}" fill="url(#fill)"/>
  <path d="${chart.line}" fill="none" stroke="${trendColor}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`
      : ''
  }
</svg>`;

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: WIDTH },
    font: FONT_OPTIONS,
  });

  return resvg.render().asPng();
}
