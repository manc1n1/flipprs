import { Request, Response } from 'express';

import { getNews } from '@/services/news.service';

export async function getNewsHandler(_req: Request, res: Response) {
  const news = await getNews();

  res.json(news);
}
