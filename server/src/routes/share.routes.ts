import { Router } from 'express';

import {
  getShareImageHandler,
  getSharePageHandler,
} from '@/controllers/share.controller';

import { createRateLimiter } from '@/middleware/rate-limit';

const router = Router();

router.get('/item/:id', createRateLimiter(), getSharePageHandler);
router.get('/item/:id/image.png', createRateLimiter(), getShareImageHandler);

export default router;
