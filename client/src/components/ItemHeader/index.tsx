import styles from './ItemHeader.module.css';

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import { ReactComponent as OSRSWikiLogo } from '@/assets/images/osrswiki.svg';
import { ReactComponent as OSRS } from '@/assets/images/osrs.svg';

import { Chip } from '@/components/Chip';
import { Equal, TrendingDown, TrendingUp } from '@/components/Icons';
import AnimatedCopyIcon from '@/components/Icons/AnimatedCopyIcon';
import AnimatedHeartIcon from '@/components/Icons/AnimatedHeartIcon';
import { LastUpdateTime } from '@/components/ItemMetrics/LastUpdateTime';
import { PriceChange } from '@/components/ItemMetrics/PriceChange';
import { Skeleton } from '@/components/Skeleton';
import WikiImage from '@/components/WikiImage';

import { useFavourites } from '@/hooks/useFavourites';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { useStickyShift } from '@/hooks/useStickyShift';

import type { TItem, TPriceChangeSummary } from '@/types/item';
import type { TTIME_RANGE_KEY } from '@/types/chart';

const formatSignedPrice = (value: number) =>
  value.toLocaleString(undefined, { signDisplay: 'always' });

const ItemHeader = memo(function ItemHeader({
  item,
  range,
  currentPrice,
  latestTrade,
  priceChangeSummary,
  loadingChange,
}: {
  item: TItem;
  range: TTIME_RANGE_KEY;
  currentPrice: number;
  latestTrade: number;
  priceChangeSummary: TPriceChangeSummary | null;
  loadingChange: boolean;
}) {
  const { isFavourite, toggleFavourite } = useFavourites();
  const isFilled = isFavourite(item.id);
  const [toggled, setToggled] = useState<{
    id: number;
    isFilled: boolean;
  } | null>(null);
  const { copy } = useCopyToClipboard();
  const [copied, setCopied] = useState(0);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const expandedHeight = useRef(0);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDocked, setIsDocked] = useState(false);
  const timestampRef = useRef<HTMLSpanElement>(null);
  const scrollThreshold = useRef(0);
  const summaryRef = useRef<HTMLDivElement>(null);

  useStickyShift(headerRef);

  useEffect(() => {
    const header = headerRef.current;
    const timestamp = timestampRef.current;

    if (!header || !timestamp) return;

    const mobile = window.matchMedia('(max-width: 47.999rem)');
    const siteHeader = document.querySelector('header');

    const handleScroll = () => {
      // An open nav would cover the expanded header, so collapse below it.
      const navHeight = parseFloat(
        document.documentElement.style.getPropertyValue('--nav-height'),
      );
      setIsScrolled(
        mobile.matches &&
          (navHeight > 0 || window.scrollY > scrollThreshold.current),
      );

      // The end of the page can push the sticky header up under the site header.
      // Measure from the site header, since overscroll can shift them together.
      const { position, top } = getComputedStyle(header);
      const siteHeaderTop = siteHeader?.getBoundingClientRect().top ?? 0;
      setIsDocked(
        position === 'sticky' &&
          header.getBoundingClientRect().top - siteHeaderTop >
            parseFloat(top) - 1,
      );
    };

    const measureHeader = () => {
      if (!header.hasAttribute('data-scrolled')) {
        expandedHeight.current = header.offsetHeight;

        header.style.setProperty(
          '--expanded-height',
          `${expandedHeight.current}px`,
        );

        scrollThreshold.current =
          timestamp.getBoundingClientRect().bottom -
          header.getBoundingClientRect().top;
      }

      handleScroll();
    };

    const observer = new ResizeObserver(measureHeader);
    const navObserver = new MutationObserver(measureHeader);

    measureHeader();
    observer.observe(header);
    observer.observe(timestamp);
    navObserver.observe(document.documentElement, {
      attributeFilter: ['style'],
    });

    window.addEventListener('scroll', handleScroll, { passive: true });
    mobile.addEventListener('change', measureHeader);

    return () => {
      observer.disconnect();
      navObserver.disconnect();
      window.removeEventListener('scroll', handleScroll);
      mobile.removeEventListener('change', measureHeader);
    };
  }, []);

  // In the compact header, shrink the price row until it fits its column.
  useLayoutEffect(() => {
    const summary = summaryRef.current;

    if (!summary) return;

    if (!isScrolled) {
      summary.style.removeProperty('--fit-scale');
      return;
    }

    const fit = () => {
      const { clientWidth, scrollWidth } = summary;
      const scale =
        scrollWidth > 0 ? Math.min(1, clientWidth / scrollWidth) : 1;

      summary.style.setProperty('--fit-scale', String(scale));
    };

    const observer = new ResizeObserver(fit);

    observer.observe(summary);
    summary
      .querySelectorAll(':scope > *, :scope > * > *')
      .forEach((child) => observer.observe(child));

    fit();

    return () => observer.disconnect();
  }, [isScrolled, loadingChange, priceChangeSummary, range]);

  const handleFavourite = useCallback(() => {
    setToggled({ id: item.id, isFilled: !isFilled });
    toggleFavourite(item.id);
  }, [isFilled, item.id, toggleFavourite]);

  const handleCopy = useCallback(async () => {
    const theme = window.matchMedia('(prefers-color-scheme: light)').matches
      ? 'light'
      : 'dark';

    const isCopied = await copy(
      `${window.location.origin}/item/${item.id}?range=${encodeURIComponent(range)}&theme=${theme}`,
      'Copied link',
    );

    if (!isCopied) return;

    setCopied((count) => count + 1);

    if (copyTimeoutRef.current) {
      clearTimeout(copyTimeoutRef.current);
    }
    copyTimeoutRef.current = setTimeout(() => {
      setCopied(0);
      copyTimeoutRef.current = null;
    }, 2000);
  }, [copy, item.id, range]);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={headerRef}
      className={styles.container}
      data-scrolled={isScrolled || undefined}
      data-docked={isDocked || undefined}
    >
      <div className={styles.layout}>
        <div className={styles.item}>
          <WikiImage
            icon={item.icon}
            alt={item.name}
          />
          <span>{item.name}</span>
          <button
            type='button'
            aria-label='Add favourite'
            onClick={handleFavourite}
            className={styles.favouriteMotionButton}
          >
            <AnimatedHeartIcon
              isFilled={isFilled}
              isAnimated={
                toggled?.id === item.id && toggled.isFilled === isFilled
              }
            />
          </button>
        </div>
        <div
          ref={summaryRef}
          className={styles.summary}
        >
          <div className={styles.currentPrice}>
            <PriceChange value={currentPrice} />
          </div>
          {loadingChange && (
            <div className={styles.priceChangeInfoRow}>
              <Skeleton width='10rem' />
            </div>
          )}
          {!loadingChange && priceChangeSummary && (
            <div
              className={`${styles.priceChangeInfoRow} ${
                priceChangeSummary.valueChange > 0
                  ? styles.positive
                  : priceChangeSummary.valueChange < 0
                    ? styles.negative
                    : ''
              }`}
            >
              <div className={styles.priceChange}>
                <PriceChange
                  value={priceChangeSummary.valueChange}
                  formatter={formatSignedPrice}
                />
              </div>
              <Chip value={priceChangeSummary.percentChange} />
              <div className={styles.trendIcon}>
                {priceChangeSummary.valueChange > 0 ? (
                  <TrendingUp />
                ) : priceChangeSummary.valueChange < 0 ? (
                  <TrendingDown />
                ) : (
                  <Equal />
                )}
              </div>
              <div className={styles.range}>{range}</div>
            </div>
          )}
        </div>
        <span
          ref={timestampRef}
          className={styles.timestamp}
        >
          {latestTrade && <>Last traded&nbsp;</>}
          <LastUpdateTime timestamp={latestTrade} />
        </span>
        <div className={styles.subheader}>
          <button
            type='button'
            title='Copy item ID'
            onClick={() => copy(String(item.id), 'Copied item ID')}
            className={styles.itemId}
          >
            Item ID: <span>{item.id}</span>
          </button>
          <div className={styles.links}>
            <a
              href={`https://oldschool.runescape.wiki/w/Special:Lookup?type=item&id=${item.id}`}
              target='_blank'
              rel='noreferrer noopener'
              aria-label='To wiki'
              className={styles.motionButton}
            >
              <OSRSWikiLogo className={styles.wikiIcon} />
            </a>
            <a
              href={`https://secure.runescape.com/m=itemdb_oldschool/viewitem?obj=${item.id}`}
              target='_blank'
              rel='noreferrer noopener'
              aria-label='To official grand exchange'
              className={styles.motionButton}
            >
              <OSRS className={styles.osrsIcon} />
            </a>
            <button
              type='button'
              aria-label='Copy to clipboard'
              onClick={handleCopy}
              className={styles.motionButton}
            >
              <AnimatedCopyIcon
                key={copied}
                isCopied={copied > 0}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

export default ItemHeader;
