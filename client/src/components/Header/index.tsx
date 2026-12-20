import styles from './Header.module.css';

import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Squeeze as Hamburger } from 'hamburger-react';
import { motion } from 'framer-motion';
import { Heart, House } from 'lucide-react';

import { Autocomplete, ItemOption } from '@/components/Autocomplete';
import Logo from '@/components/Logo';

import { useItemsQuery } from '@/hooks/useItemsQuery';

import type { TSearchItem } from '@/types/item';

const MotionLink = motion.create(Link);

const Header = () => {
  const [isOpen, setOpen] = useState(false);
  const [hasScrolledPastThreshold, setHasScrolledPastThreshold] =
    useState(false);
  const [isAutocompleteFocused, setIsAutocompleteFocused] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isHomePage = pathname === '/';
  const showAutocomplete =
    !isHomePage || hasScrolledPastThreshold || isAutocompleteFocused;
  const { data: items = [], isLoading: loadingItems } = useItemsQuery();
  const headerRef = useRef<HTMLElement | null>(null);
  const autocompleteRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isHomePage) {
      setHasScrolledPastThreshold(false);
      return;
    }

    const updateSearchVisibility = () => {
      const search = document.querySelector('main [data-autocomplete-input]');
      const header = headerRef.current;
      if (!search || !header) return;

      setHasScrolledPastThreshold(
        search.getBoundingClientRect().bottom <=
          header.getBoundingClientRect().bottom,
      );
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
  }, [isHomePage, loadingItems]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;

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
  }, [pathname]);

  const closeMenu = () => setOpen(false);

  const handleSelect = (item: TSearchItem) => {
    autocompleteRef.current?.blur();
    setIsAutocompleteFocused(false);
    navigate(`/item/${item.id}`);
  };

  return (
    <header
      ref={headerRef}
      className={styles.header}
    >
      <div className={styles.container}>
        <div
          data-clickfx='link'
          className={styles.hamburger}
        >
          <Hamburger
            toggled={isOpen}
            toggle={setOpen}
            size={25}
            duration={0.2}
            rounded
            hideOutline={false}
            label='Show menu'
          />
        </div>
        <Link
          className={styles.brand}
          aria-label='flipp.rs home'
          onClick={closeMenu}
          to='/'
        >
          <Logo />
        </Link>
        {showAutocomplete && (
          <motion.div
            className={styles.autocompleteContainer}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onFocusCapture={() => {
              closeMenu();
              setIsAutocompleteFocused(true);
            }}
            onBlurCapture={() => setIsAutocompleteFocused(false)}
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
        <nav className={`${styles.nav} ${isOpen ? styles.navOpen : ''}`}>
          <MotionLink
            className={`${styles.navItem} ${styles.mobileOnly}`}
            to='/'
            onClick={closeMenu}
            whileTap={{ scale: 0.99 }}
          >
            <House size={22} />
            <span className={styles.navItemLabel}>Home</span>
          </MotionLink>
          <MotionLink
            className={styles.navItem}
            to='/favourites'
            onClick={closeMenu}
            whileTap={{ scale: 0.99 }}
          >
            <Heart size={22} />
            <span className={styles.navItemLabel}>Favourites</span>
          </MotionLink>
        </nav>
      </div>
    </header>
  );
};

export default Header;
