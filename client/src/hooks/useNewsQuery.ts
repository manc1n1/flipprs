import { useQuery } from '@tanstack/react-query';

import { getNews } from '@/api/news';

import type { INewsItemResponse } from '@/types/news';

export function useNewsQuery() {
  return useQuery<INewsItemResponse[]>({
    queryKey: ['news'],
    queryFn: getNews,
    staleTime: 1000 * 60 * 30,
  });
}
