import styles from './Header.module.css';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

import AnimatedMenuIcon from '@/components/Icons/AnimatedMenuIcon';
import { Autocomplete, ItemOption } from '@/components/Autocomplete';
import GlassButton from '@/components/GlassButton';
import GlassButtonGroup from '@/components/GlassButton/GlassButtonGroup';
import GlassGroup from '@/components/Glass/GlassGroup';
import GlassHighlight from '@/components/Glass/GlassHighlight';
import { Heart, HeartFilled, Home } from '@/components/Icons';
import Logo from '@/components/Logo';

import { useSearch } from '@/contexts/search';

import { useItemsQuery } from '@/hooks/useItemsQuery';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useStickyShift } from '@/hooks/useStickyShift';

import type { TSearchItem } from '@/types/item';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, activeIcon: Home, mobileOnly: true },
  {
    to: '/favourites',
    label: 'Favourites',
    icon: Heart,
    activeIcon: HeartFilled,
    mobileOnly: false,
    iconClass: styles.heartIcon,
  },
];

const HIGHLIGHT_SLIDE_MS = 250;

const handOverFocus = (
  from: HTMLInputElement | null,
  to: HTMLInputElement | null,
) => {
  if (!from || !to || document.activeElement !== from) return;
  const { selectionStart, selectionEnd } = from;
  to.focus({ preventScroll: true });
  to.setSelectionRange(selectionStart, selectionEnd);
};

const getPageSearch = () =>
  document.querySelector<HTMLInputElement>('main [data-autocomplete-input]');

const Header = () => {
  const [isOpen, setOpen] = useState(false);
  const [navHover, setNavHover] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isHomePage = pathname === '/';
  const { isDocked, setIsDocked, setIsOpen: setSearchOpen } = useSearch();
  const showAutocomplete = !isHomePage || isDocked;
  const { data: items = [], isLoading: loadingItems } = useItemsQuery();
  const headerRef = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const touchStart = useRef<number | null>(null);
  const autocompleteRef = useRef<HTMLInputElement | null>(null);
  const searchTouched = useRef(false);

  useStickyShift(headerRef);

  useEffect(() => {
    if (!isHomePage) {
      setIsDocked(false);
      return;
    }

    const updateSearchVisibility = () => {
      const search = getPageSearch();
      const header = headerRef.current;
      if (!search || !header) return;

      const docked =
        search.getBoundingClientRect().bottom <=
        header.getBoundingClientRect().bottom;

      if (!docked) handOverFocus(autocompleteRef.current, search);
      setIsDocked(docked);
    };

    updateSearchVisibility();
    window.addEventListener('scroll', updateSearchVisibility, {
      passive: true,
    });
    window.addEventListener('resize', updateSearchVisibility);

    return () => {
      window.removeEventListener('scroll', updateSearchVisibility);
      window.removeEventListener('resize', updateSearchVisibility);
    };
  }, [isHomePage, loadingItems, setIsDocked]);

  useLayoutEffect(() => {
    if (isDocked) handOverFocus(getPageSearch(), autocompleteRef.current);
  }, [isDocked]);

  // Publish the open dropdown's height so sticky content can sit below it.
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!isOpen || !nav) return;

    const root = document.documentElement;
    const updateNavHeight = () => {
      const isDropdown = getComputedStyle(nav).position === 'absolute';
      root.style.setProperty(
        '--nav-height',
        `${isDropdown ? nav.offsetHeight : 0}px`,
      );
    };

    const observer = new ResizeObserver(updateNavHeight);

    updateNavHeight();
    observer.observe(nav);

    return () => {
      observer.disconnect();
      root.style.removeProperty('--nav-height');
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: globalThis.MouseEvent | TouchEvent) => {
      const target = event.target as Element;

      if (target.closest('[data-docked]')) return;

      if (!headerRef.current?.contains(target)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
    setSearchOpen(false);
  }, [pathname, setSearchOpen]);

  const closeMenu = () => setOpen(false);

  const isWide = useMediaQuery('(min-width: 64rem)');
  const navItems = NAV_ITEMS.filter(({ mobileOnly }) => !isWide || !mobileOnly);

  // Show the highlight on the hovered or pressed button, otherwise on the current
  // page's button. -1 hides it on pages without one.
  const currentNavItem = navItems.findIndex(({ to }) => to === pathname);
  const highlightIndex = navHover ?? currentNavItem;

  const resetHighlight = () => {
    touchStart.current = null;
    setNavHover(null);
  };

  // Mouse: the highlight follows the pointer and resets when it leaves the nav.
  // Touch is ignored here because lifting a finger also fires a leave event,
  // which would send the highlight back before the click arrives.
  const handleNavEnter = (event: PointerEvent, index: number) => {
    if (event.pointerType !== 'touch') setNavHover(index);
  };

  const handleNavLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'touch') resetHighlight();
  };

  // Touch: move the highlight as soon as the finger lands.
  const handleNavDown = (event: PointerEvent, index: number) => {
    if (event.pointerType !== 'touch') return;
    touchStart.current = event.timeStamp;
    setNavHover(index);
  };

  // Sliding off the button before lifting means no click, so reset the highlight.
  const handleNavUp = (event: PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== 'touch') return;
    const released = document.elementFromPoint(event.clientX, event.clientY);
    if (!event.currentTarget.contains(released)) resetHighlight();
  };

  // The link changes the page. This closes the open menu and clears the highlight.
  const handleNavClick = (event: MouseEvent, to: string) => {
    // After a touch, keep the menu open until HIGHLIGHT_SLIDE_MS has passed since the
    // finger landed, so the highlight is seen arriving. A mouse or keyboard click has
    // no touch start, so it closes the menu right away.
    const elapsed =
      touchStart.current === null
        ? HIGHLIGHT_SLIDE_MS
        : event.timeStamp - touchStart.current;
    const wait =
      reduced || to === pathname
        ? 0
        : Math.max(0, HIGHLIGHT_SLIDE_MS - elapsed);

    setTimeout(() => {
      closeMenu();
      resetHighlight();
    }, wait);
  };

  // When the keyboard opens, iOS Safari scrolls the page to reveal the input even
  // though the header is already in view. On the home page that brings the page's
  // own search back, showing two. Focus it here instead, without scrolling.
  const handleSearchPointerDown = (event: PointerEvent) => {
    searchTouched.current = event.pointerType === 'touch';
  };

  const handleSearchMouseDown = (event: MouseEvent) => {
    const input = autocompleteRef.current;
    if (!searchTouched.current || !input) return;
    if (document.activeElement === input) return;
    if (!input.closest('label')?.contains(event.target as Node)) return;

    event.preventDefault();
    input.focus({ preventScroll: true });
  };

  const handleSelect = (item: TSearchItem) => {
    autocompleteRef.current?.blur();
    navigate(`/item/${item.id}`);
  };

  return (
    <header
      ref={headerRef}
      className={styles.header}
    >
      <GlassGroup className={styles.container}>
        <GlassButton
          className={styles.hamburger}
          aria-label='Show menu'
          aria-expanded={isOpen}
          onClick={() => setOpen(!isOpen)}
          icon={<AnimatedMenuIcon isOpen={isOpen} />}
        />
        <GlassButton
          className={styles.brand}
          aria-label='flipp.rs home'
          to='/'
          onClick={closeMenu}
          icon={<Logo />}
          current={isHomePage}
        >
          flipp.rs
        </GlassButton>
        {showAutocomplete && (
          <motion.div
            className={styles.autocompleteContainer}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onPointerDown={handleSearchPointerDown}
            onMouseDown={handleSearchMouseDown}
            onFocusCapture={closeMenu}
          >
            <Autocomplete
              ref={autocompleteRef}
              loading={loadingItems}
              options={items}
              onSelect={handleSelect}
              getOptionLabel={(item: TSearchItem) => item.name}
              renderOption={(item) => <ItemOption item={item} />}
            />
          </motion.div>
        )}
        <nav
          ref={navRef}
          className={`${styles.nav} ${isOpen ? styles.navOpen : ''}`}
        >
          {isWide ? (
            <GlassButtonGroup>
              {navItems.map(({ to, label, icon, activeIcon, iconClass }) => {
                const Icon = to === pathname ? activeIcon : icon;
                return (
                  <GlassButton
                    key={to}
                    to={to}
                    icon={
                      <Icon
                        size={24}
                        className={iconClass}
                      />
                    }
                    current={to === pathname}
                  >
                    {label}
                  </GlassButton>
                );
              })}
            </GlassButtonGroup>
          ) : (
            <div
              className={styles.navItems}
              onPointerLeave={handleNavLeave}
            >
              <AnimatePresence>
                {highlightIndex >= 0 && (
                  <GlassHighlight
                    index={highlightIndex}
                    count={navItems.length}
                    height='var(--control-size)'
                  />
                )}
              </AnimatePresence>
              {navItems.map(
                ({ to, label, icon, activeIcon, iconClass }, index) => {
                  const Icon = to === pathname ? activeIcon : icon;
                  return (
                    <Link
                      key={to}
                      className={styles.navItem}
                      draggable={false}
                      aria-current={to === pathname ? 'page' : undefined}
                      data-highlighted={index === highlightIndex || undefined}
                      to={to}
                      onClick={(event) => handleNavClick(event, to)}
                      onPointerEnter={(event) => handleNavEnter(event, index)}
                      onPointerDown={(event) => handleNavDown(event, index)}
                      onPointerUp={handleNavUp}
                      onPointerCancel={resetHighlight}
                    >
                      <Icon
                        size={24}
                        className={iconClass}
                      />
                      <span>{label}</span>
                    </Link>
                  );
                },
              )}
            </div>
          )}
        </nav>
      </GlassGroup>
    </header>
  );
};

export default Header;
