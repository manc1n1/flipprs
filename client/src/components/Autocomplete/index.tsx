import styles from './Autocomplete.module.css';

import {
  forwardRef,
  KeyboardEvent,
  Ref,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from 'framer-motion';
import { FixedSizeList as List } from 'react-window';

import { HighlightContext } from './highlightContext';
import { HighlightList } from './HighlightList';

import Glass from '@/components/Glass';
import GlassGroup from '@/components/Glass/GlassGroup';
import { Close, Command } from '@/components/Icons';
import { type IItemData, MemoizedRow } from '@/components/Row';
import WikiImage from '@/components/WikiImage';
import { LoadingStatus, Skeleton } from '@/components/Skeleton';

import { useSearch } from '@/contexts/search';

import { useClickOutside } from '@/hooks/useClickOutside';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback';

import { searchShortcut } from '@/utils/shortcuts';

import type { TSearchItem } from '@/types/item';

const LIST_PADDING = 6;

/* The lower edge leads on the way out and trails on the way back, so the glass
   stretches between the two. */
const DROPDOWN: Variants = {
  tucked: {
    '--top': 0,
    '--bottom': 0,
    pointerEvents: 'none',
    transition: {
      '--top': { duration: 0.18, ease: [0.5, 0, 0.3, 1] },
      '--bottom': { duration: 0.28, ease: [0.5, 0, 0.3, 1] },
    },
  },
  open: {
    '--top': 1,
    '--bottom': 1,
    pointerEvents: 'auto',
    transition: {
      '--top': { type: 'spring', stiffness: 260, damping: 24 },
      '--bottom': { type: 'spring', stiffness: 420, damping: 30 },
    },
  },
};

/* Reduced motion: fade in place instead. */
const DROPDOWN_FADE: Variants = {
  tucked: { '--top': 1, '--bottom': 1, opacity: 0, pointerEvents: 'none' },
  open: { '--top': 1, '--bottom': 1, opacity: 1, pointerEvents: 'auto' },
};
const FADE = { duration: 0.15 };

export function ItemOption({ item }: { item: TSearchItem }) {
  return (
    <div className={styles.option}>
      <WikiImage
        icon={item.icon}
        alt=''
      />
      <span>{item.name}</span>
    </div>
  );
}

interface IAutocompleteProps<T extends TSearchItem> {
  loading?: boolean;
  active?: boolean;
  options: T[];
  renderOption: (option: T) => React.ReactNode;
  getOptionLabel: (option: T) => string;
  onSelect: (option: T) => void;
  placeholder?: string;
  itemHeight?: number;
  minChars?: number;
}

export const Autocomplete = forwardRef<
  HTMLInputElement,
  IAutocompleteProps<TSearchItem>
>(function Autocomplete<T extends TSearchItem>(
  {
    loading,
    active = true,
    options,
    renderOption,
    getOptionLabel,
    onSelect,
    placeholder = 'Search items...',
    itemHeight = 44,
    minChars = 1,
  }: IAutocompleteProps<T>,
  ref: Ref<unknown>,
) {
  const {
    inputValue,
    setInputValue,
    isOpen,
    setIsOpen,
    highlightedIndex,
    setHighlightedIndex,
  } = useSearch();
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<List>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const reduced = useReducedMotion();

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  useImperativeHandle(ref, () => inputRef.current);

  const debouncedQuery = useDebouncedValue(inputValue);
  const hasQuery = debouncedQuery.trim().length >= minChars;

  const itemCount = options.filter((option) =>
    getOptionLabel(option).toLowerCase().includes(inputValue.toLowerCase()),
  );

  const filteredOptions = useMemo(() => {
    if (!hasQuery) return [];
    const query = inputValue.toLowerCase();
    return options.filter((option) =>
      getOptionLabel(option).toLowerCase().includes(query),
    );
  }, [getOptionLabel, hasQuery, inputValue, options]);

  const updateFilteredOptions = useDebouncedCallback((val: string) => {
    const query = val.trim().toLowerCase();
    const currQuery = query.length >= minChars;
    if (!currQuery) {
      setIsOpen(false);
      setHighlightedIndex(-1);
      return;
    }

    let count = 0;
    for (const option of options) {
      if (getOptionLabel(option).toLowerCase().includes(query)) count++;
    }
    setIsOpen(count > 0);
    setHighlightedIndex(count ? 0 : -1);
  });

  const visibleCount = Math.min(filteredOptions.length, 5);
  const dynamicHeight = visibleCount * itemHeight;
  const isShown = active && isOpen && filteredOptions.length > 0;

  const highlight = useMemo(
    () => ({
      index: highlightedIndex,
      count: filteredOptions.length,
      height: itemHeight,
    }),
    [highlightedIndex, filteredOptions.length, itemHeight],
  );

  useClickOutside(containerRef, () => {
    if (active) setIsOpen(false);
  });

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      if (hasQuery && filteredOptions.length > 0) setIsOpen(true);
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        if (!filteredOptions.length) return;
        e.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % filteredOptions.length);
        break;
      case 'ArrowUp':
        if (!filteredOptions.length) return;
        e.preventDefault();
        setHighlightedIndex(
          (prev) =>
            (prev - 1 + filteredOptions.length) % filteredOptions.length,
        );
        break;
      case 'Enter': {
        if (!filteredOptions.length) return;
        e.preventDefault();
        const pickIndex = highlightedIndex >= 0 ? highlightedIndex : 0;
        const itemToSelect = filteredOptions[pickIndex];
        if (itemToSelect) {
          handleSelect(itemToSelect);
        }
        break;
      }
      case 'Escape':
        setIsOpen(false);
        break;
    }
  };

  useEffect(() => {
    if (highlightedIndex >= 0) {
      listRef.current?.scrollToItem(highlightedIndex, 'smart');
    }
  }, [active, highlightedIndex]);

  useEffect(() => {
    listRef.current?.scrollTo(0);
  }, [inputValue]);

  const handleClear = () => {
    inputRef.current?.focus({ preventScroll: true });
    setInputValue('');
    setIsOpen(false);
    setHighlightedIndex(-1);
    updateFilteredOptions('');
  };

  const handleSelect = async (item: T) => {
    onSelect(item);
    setIsOpen(false);
    setInputValue('');
    setHighlightedIndex(-1);
    scrollToTop();
  };

  if (loading) {
    return (
      <div className={styles.autocompleteContainer}>
        <LoadingStatus>Loading search items</LoadingStatus>
        <Skeleton
          height='var(--control-size)'
          borderRadius='var(--glass-pixel)'
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={styles.autocompleteContainer}
    >
      <GlassGroup
        className={styles.search}
        meltOn={String(isShown)}
      >
        <label className={styles.searchField}>
          <Glass
            melts
            className={styles.fieldGlass}
          />
          <input
            ref={inputRef}
            className={styles.autocompleteInput}
            data-autocomplete-input
            type='text'
            name='search'
            aria-label='Search items'
            aria-keyshortcuts={searchShortcut.ariaKeys}
            value={inputValue}
            placeholder={placeholder}
            onChange={(e) => {
              const val = e.target.value;
              const canStayOpen = isOpen && val.trim().length >= minChars;
              setInputValue(val);
              setIsOpen(canStayOpen);
              setHighlightedIndex(canStayOpen ? 0 : -1);
              updateFilteredOptions(val);
            }}
            onFocus={(e) => {
              if (e.relatedTarget?.matches('[data-autocomplete-input]')) {
                return;
              }
              if (filteredOptions.length > 0) {
                setIsOpen(true);
              }
            }}
            onKeyDown={handleKeyDown}
          />
          <span className={styles.itemCount}>
            {!inputValue && (
              <kbd
                className={styles.shortcut}
                aria-hidden='true'
              >
                {searchShortcut.modifier === 'command' ? (
                  <Command className={styles.shortcutIcon} />
                ) : (
                  searchShortcut.modifier
                )}
                <span>K</span>
              </kbd>
            )}
            {itemCount.length !== 1 && (
              <span className={styles.count}>{itemCount.length} items</span>
            )}
            <span
              className={options.length > 0 ? styles.dot : styles.dotOffline}
            />
          </span>
          {inputValue && (
            <button
              type='button'
              className={styles.clear}
              aria-label='Clear search'
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleClear}
            >
              <Close size={18} />
            </button>
          )}
        </label>
        {/* A new key swaps the dropdown without melting when the home page's search
            and the header's hand over to each other. */}
        <AnimatePresence
          key={String(active)}
          initial={false}
        >
          {isShown && (
            <motion.div
              className={styles.dropdown}
              variants={reduced ? DROPDOWN_FADE : DROPDOWN}
              transition={FADE}
              initial='tucked'
              animate='open'
              exit='tucked'
              style={{ height: dynamicHeight + 2 * LIST_PADDING }}
            >
              {/* The first row's highlight already has a glint in the top left. */}
              <Glass
                melts
                frosted
                glints='end'
                className={styles.dropdownGlass}
              />
              <div className={styles.dropdownContent}>
                <HighlightContext.Provider value={highlight}>
                  <List<IItemData<T>>
                    ref={listRef}
                    height={dynamicHeight}
                    width='100%'
                    overscanCount={10}
                    innerElementType={HighlightList}
                    children={MemoizedRow}
                    itemSize={itemHeight}
                    itemCount={filteredOptions.length}
                    itemKey={(index, { filteredOptions }) =>
                      filteredOptions[index].id
                    }
                    itemData={{
                      filteredOptions,
                      highlightedIndex,
                      renderOption,
                      onSelect: handleSelect,
                      getOptionLabel,
                      setInputValue,
                      setIsOpen,
                      setHighlightedIndex,
                    }}
                  />
                </HighlightContext.Provider>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </GlassGroup>
    </div>
  );
});
