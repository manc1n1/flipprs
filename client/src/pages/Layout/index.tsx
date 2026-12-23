import styles from './Layout.module.css';

import { useEffect, useMemo, useState } from 'react';
import { Outlet } from 'react-router-dom';

import Header from '@/components/Header';
import Footer from '@/components/Footer';

import { SearchContext } from '@/contexts/search';

import { useDismissKeyboardOnDrag } from '@/hooks/useDismissKeyboardOnDrag';

import { isSearchShortcut } from '@/utils/shortcuts';

const Layout = () => {
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [isDocked, setIsDocked] = useState(false);

  const search = useMemo(
    () => ({
      inputValue,
      setInputValue,
      isOpen,
      setIsOpen,
      highlightedIndex,
      setHighlightedIndex,
      isDocked,
      setIsDocked,
    }),
    [inputValue, isOpen, highlightedIndex, isDocked],
  );

  useDismissKeyboardOnDrag();

  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !isSearchShortcut(e)) return;

      const input = document.querySelector<HTMLInputElement>(
        'input[data-autocomplete-input]',
      );
      if (!input) return;

      e.preventDefault();
      input.focus();
      input.select();
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  return (
    <SearchContext.Provider value={search}>
      <Header />
      <main className={styles.layoutContainer}>
        <Outlet />
      </main>
      <Footer />
    </SearchContext.Provider>
  );
};

export default Layout;
