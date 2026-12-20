import { request } from '@/api/client';

import type { INewsItemResponse } from '@/types/news';

export function getNews(): Promise<INewsItemResponse[]> {
  return request<INewsItemResponse[]>('/news');
}
