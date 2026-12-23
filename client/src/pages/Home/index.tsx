import styles from './Home.module.css';

import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';

import Item from '@/pages/Home/Item';

import { Autocomplete, ItemOption } from '@/components/Autocomplete';
import { Carousel } from '@/components/Carousel';
import Marquee from '@/components/Marquee';

import { useSearch } from '@/contexts/search';

import { useItemsQuery } from '@/hooks/useItemsQuery';
import { useNewsQuery } from '@/hooks/useNewsQuery';

import type { TSearchItem } from '@/types/item';

import { MARQUEE_ITEMS } from '@/constants';

const Home = () => {
  const { itemId } = useParams<{ itemId: string }>();
  const navigate = useNavigate();
  const { isDocked } = useSearch();
  const { data: items = [], isLoading: loadingItems } = useItemsQuery();
  const { data: news = [], isLoading: loadingNews } = useNewsQuery();

  const handleSelect = (item: TSearchItem) => {
    navigate(`item/${item.id}`);
  };

  if (itemId) {
    const id = Number(itemId);
    return <Item itemId={id} />;
  }

  return (
    <div className={styles.homeContainer}>
      <div className={styles.marqueeContainer}>
        <Marquee>
          {MARQUEE_ITEMS.map((item) => (
            <img
              className={styles.marqueeImg}
              src={`/${item}.png`}
              key={item}
            />
          ))}
        </Marquee>
      </div>
      <motion.div
        className={styles.autocompleteContainer}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Autocomplete
          loading={loadingItems}
          active={!isDocked}
          options={items}
          onSelect={handleSelect}
          getOptionLabel={(item: TSearchItem) => item.name}
          renderOption={(item) => <ItemOption item={item} />}
        />
      </motion.div>
      {(loadingNews || news.length > 0) && (
        <Carousel
          cards={news}
          loading={loadingNews}
        />
      )}
    </div>
  );
};

export default Home;
