import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import * as AnalyticsController from './analytics.controller';

const router = Router();

// Tenant analytics – accessible to all authenticated tenant members
router.get('/', AnalyticsController.getTenantAnalytics);
router.get('/usage', AnalyticsController.getTenantUsage);
// Platform-wide analytics – SUPER_ADMIN only (no tenant context needed)
router.get('/super', authorize(Role.SUPER_ADMIN), AnalyticsController.getSuperAnalytics);
router.get('/super/usage', authorize(Role.SUPER_ADMIN), AnalyticsController.getAllTenantsUsage);

export default router;
