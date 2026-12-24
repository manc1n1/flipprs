import styles from './Favourites.module.css';

import { useMemo, useRef } from 'react';
import { Download, FileWarning, Plus, Upload } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { toast } from 'sonner';

import { getFavouriteColumns } from './columns';
import { throwAway } from './throwAway';

import AnimatedBreakingHeartIcon from '@/components/AnimatedBreakingHeartIcon';
import AnimatedTrashIcon from '@/components/AnimatedTrashIcon';
import { Table } from '@/components/Table';
import FloatingActionButton, {
  type IFABAction,
} from '@/components/FloatingActionButton';

import {
  getAllFavourites,
  deleteAllFavourites,
  setFavourite,
} from '@/db/favouritesDB';

import { useFavourites } from '@/hooks/useFavourites';
import { useFavouriteItemsQuery } from '@/hooks/useFavouriteItemsQuery';
import { useMediaQuery } from '@/hooks/useMediaQuery';

import type { TItem } from '@/types/item';

const getRowKey = (row: TItem) => row.id;

const Favourites = () => {
  const {
    favourites,
    isLoadingFavourites,
    toggleFavourite,
    refresh,
    deleteAll,
  } = useFavourites();

  const { favItems, loading } = useFavouriteItemsQuery({
    favourites,
    isLoadingFavourites,
  });

  const exportFavourites = async () => {
    const itemIds = await getAllFavourites();

    if (itemIds.length > 0) {
      const blob = new Blob([JSON.stringify(itemIds, null, 2)], {
        type: 'application/json',
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');

      a.href = url;
      a.download = 'flipprs-favourites.json';
      a.click();

      URL.revokeObjectURL(url);
    } else {
      toast.error('No favourites to export', {
        id: 'no-favourites-export-toast',
        icon: <FileWarning />,
        duration: 1500,
      });
    }
  };

  const importFavourites = () => {
    const input = document.createElement('input');

    input.type = 'file';
    input.accept = 'application/json';

    input.onchange = async () => {
      const file = input.files?.[0];

      if (!file) return;

      try {
        const text = await file.text();
        const itemIds: number[] = JSON.parse(text);

        await deleteAllFavourites();
        await Promise.all(itemIds.map((itemId) => setFavourite(itemId)));
        await refresh();

        const bc = new BroadcastChannel('favourites-sync');
        bc.postMessage('update');
        bc.close();

        toast.success(`Imported ${itemIds.length} favourites`, {
          id: 'import-favourites-toast',
          icon: <Download />,
          duration: 1500,
        });
      } catch {
        toast.error('Invalid file format', {
          id: 'invalid-favourites-file-toast',
          icon: <FileWarning />,
          duration: 1500,
        });
      }
    };

    input.click();
  };

  const table = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const isPhone = useMediaQuery('(max-width: 47.99rem)');
  const hasFavourites = favourites.length > 0;

  const throwTable = (button: HTMLElement) =>
    table.current
      ? throwAway(table.current, button)
      : { finished: Promise.resolve(), undo: () => {} };

  const clearFavourites = async () => {
    try {
      await deleteAll();
    } catch {
      table.current?.getAnimations().forEach((a) => a.cancel());
      toast.error("Couldn't clear favourites", {
        id: 'clear-favourites-toast',
        duration: 1500,
      });
    }
  };

  const actions: IFABAction[] = [
    {
      icon: <Download />,
      label: 'Import favourites',
      onClick: importFavourites,
    },
    ...(hasFavourites
      ? [
          {
            icon: <Upload />,
            label: 'Export favourites',
            onClick: exportFavourites,
          },
          {
            icon: <AnimatedTrashIcon />,
            label: 'Clear favourites',
            mustHold: true,
            holdEffect: throwTable,
            onClick: clearFavourites,
          },
        ]
      : []),
  ];

  const columns = useMemo(
    () => getFavouriteColumns(toggleFavourite),
    [toggleFavourite],
  );

  const hasTable = loading || hasFavourites;
  const menuPlace = hasTable ? favItems.length : 'empty';

  if (isLoadingFavourites) return null;

  return (
    <div className={`${styles.page} ${hasTable ? '' : styles.pageEmpty}`}>
      {hasTable ? (
        <Table
          ref={table}
          label='Favourites'
          columns={columns}
          rows={favItems}
          getRowKey={getRowKey}
          loading={loading}
          placeholderRows={Math.min(favourites.length || 8, 20)}
          fullPage
          sortStorageKey='favourites-sort'
        />
      ) : (
        <AnimatedBreakingHeartIcon className={styles.noFavouritesIcon} />
      )}
      {(!loading || favItems.length > 0) && (
        <motion.div
          layout={isPhone ? false : 'position'}
          layoutDependency={menuPlace}
          transition={{ duration: reduced ? 0 : 0.3 }}
          className={styles.menu}
        >
          <FloatingActionButton
            actions={actions}
            icon={<Plus />}
            label='Open menu'
            closeLabel='Close menu'
          />
        </motion.div>
      )}
    </div>
  );
};

export default Favourites;
