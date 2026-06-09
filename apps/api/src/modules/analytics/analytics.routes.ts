import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import * as AnalyticsController from './analytics.controller';

const router = Router();

// Tenant analytics – accessible to all authenticated tenant members
router.get('/', AnalyticsController.getTenantAnalytics);
// Platform-wide analytics – SUPER_ADMIN only
router.get('/super', authorize(Role.SUPER_ADMIN), AnalyticsController.getSuperAnalytics);

export default router;
