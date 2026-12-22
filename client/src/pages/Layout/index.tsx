import styles from './Layout.module.css';

import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';

import Header from '@/components/Header';
import Footer from '@/components/Footer';

import { isSearchShortcut } from '@/utils/shortcuts';

const Layout = () => {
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
    <>
      <Header />
      <main className={styles.layoutContainer}>
        <Outlet />
      </main>
      <Footer />
    </>
  );
};

export default Layout;
