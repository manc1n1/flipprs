import type { Request, Response } from 'express';

import { env } from '@/config/env';

import { isValidIdCached } from '@/services/cache/valid-ids-cache';
import {
  describeSnapshot,
  escapeXml,
  formatPrice,
  getShareSnapshot,
  getTrendColor,
  parseShareRange,
  parseShareTheme,
  renderShareImage,
} from '@/services/share.service';

import { logger } from '@/utils/logger';

const IMAGE_CACHE_SECONDS = 300;

function getSiteUrl(): string {
  const origins =
    env.RAILWAY_ENVIRONMENT_NAME === 'production'
      ? env.CORS_ORIGINS_PROD
      : env.CORS_ORIGINS_DEV;

  // The first CORS origin is the site's canonical public URL.
  return (origins[0] ?? '').replace(/\/$/, '');
}

function getApiUrl(req: Request): string {
  if (env.RAILWAY_PUBLIC_DOMAIN) return `https://${env.RAILWAY_PUBLIC_DOMAIN}`;

  return `${req.protocol}://${req.get('host')}`;
}

function parseId(req: Request, res: Response): number | null {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || !isValidIdCached(id)) {
    res.status(404).json({ error: 'Item not found', code: 'NOT_FOUND' });
    return null;
  }

  return id;
}

export async function getShareImageHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req, res);
  if (id == null) return;

  const range = parseShareRange(req.query.range);

  try {
    const snapshot = await getShareSnapshot(id, range);
    const png = await renderShareImage(
      snapshot,
      parseShareTheme(req.query.theme),
    );

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader(
      'Cache-Control',
      `public, max-age=${IMAGE_CACHE_SECONDS}, s-maxage=${IMAGE_CACHE_SECONDS}`,
    );
    res.status(200).send(png);
  } catch (error) {
    logger.error('Failed to render share image', { id, range, error });
    res.status(500).json({ error: 'Failed to render share image' });
  }
}

export async function getSharePageHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req, res);
  if (id == null) return;

  const range = parseShareRange(req.query.range);
  const theme = parseShareTheme(req.query.theme);
  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}/item/${id}?range=${range}`;
  // Bucket the image URL so embed caches pick up fresh prices.
  const version = Math.floor(Date.now() / (IMAGE_CACHE_SECONDS * 1000));
  const imageUrl = `${getApiUrl(req)}/share/item/${id}/image.png?range=${range}&theme=${theme}&v=${version}`;

  try {
    const snapshot = await getShareSnapshot(id, range);
    const title = `${snapshot.item.name} - ${formatPrice(snapshot.currentPrice)}`;
    const description = describeSnapshot(snapshot);
    const color = getTrendColor(theme, snapshot.valueChange);

    const t = escapeXml(title);
    const d = escapeXml(description);
    const u = escapeXml(pageUrl);
    const i = escapeXml(imageUrl);

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${t} | flipp.rs</title>
<meta name="description" content="${d}" />
<meta name="theme-color" content="${color}" />
<link rel="canonical" href="${u}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="flipp.rs" />
<meta property="og:title" content="${t}" />
<meta property="og:description" content="${d}" />
<meta property="og:url" content="${u}" />
<meta property="og:image" content="${i}" />
<meta property="og:image:type" content="image/png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${t} price chart" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${t}" />
<meta name="twitter:description" content="${d}" />
<meta name="twitter:image" content="${i}" />
<meta http-equiv="refresh" content="0; url=${u}" />
</head>
<body><a href="${u}">${t}</a></body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', `public, max-age=${IMAGE_CACHE_SECONDS}`);
    res.status(200).send(html);
  } catch (error) {
    logger.error('Failed to build share page', { id, range, error });
    res.redirect(302, pageUrl);
  }
}
