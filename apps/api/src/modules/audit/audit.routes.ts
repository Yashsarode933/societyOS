import { Role } from '@prisma/client';
import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { resolveTenant } from '../../middleware/tenant.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as AuditController from './audit.controller';
import * as AuditExportController from './audit.controller.export';
import { listAuditSchema } from './audit.schema';
import { exportRateLimit } from '../../middleware/rateLimit.middleware';

const router = Router();

// GET /api/audit - list audit logs (manager+, admin, super_admin)
router.get('/', authenticate, resolveTenant, authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN), validate(listAuditSchema), AuditController.listAuditLogs);

// GET /api/audit/export - export CSV (manager+, admin, super_admin)
// apply export-specific rate limiter and tenant resolution
router.get('/export', authenticate, resolveTenant, authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN), exportRateLimit, AuditExportController.exportAuditCsv);

export default router;
