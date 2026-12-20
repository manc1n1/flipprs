import Parser from 'rss-parser';

import { env } from '@/config/env';

import type { INewsItem } from '@/types/news';

const RSS_URL = env.RSS_URL;

const CACHE_TTL = 1000 * 60 * 30;

const parser = new Parser();

let cachedNews: INewsItem[] = [];
let lastFetched = 0;

export async function getNews(): Promise<INewsItem[]> {
  const isCacheValid = Date.now() - lastFetched < CACHE_TTL;

  if (isCacheValid && cachedNews.length) return cachedNews;

  const feed = await parser.parseURL(RSS_URL);

  cachedNews = feed.items.map((item) => {
    return {
      title: item.title ?? '',
      imageUrl: item.enclosure?.url ?? '',
      description: item.contentSnippet ?? '',
      categories: item.categories ?? [],
      link: item.link ?? '',
      publishDate: item.isoDate ?? '',
    };
  });

  lastFetched = Date.now();

  return cachedNews;
}
