import { Router } from 'express';

import { API_PREFIX, INTERNAL_PREFIX, ROOT, SHARE_PREFIX } from '@/config/app';

import healthRoutes from '@/routes/health.routes';
import internalRoutes from '@/routes/internal';
import apiRoutes from '@/routes/api';
import shareRoutes from '@/routes/share.routes';

const router = Router();

router.use(ROOT, healthRoutes);
router.use(INTERNAL_PREFIX, internalRoutes);
router.use(API_PREFIX, apiRoutes);
router.use(SHARE_PREFIX, shareRoutes);

export default router;
