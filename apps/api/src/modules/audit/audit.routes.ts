import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as AuditController from './audit.controller';
import { listAuditSchema } from './audit.schema';

const router = Router();

// GET /api/audit - list audit logs (manager+, admin, super_admin)
router.get('/', authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN), validate(listAuditSchema), AuditController.listAuditLogs);

// GET /api/audit/export - export CSV (manager+, admin, super_admin)
import * as AuditExportController from './audit.controller.export';
import { exportRateLimit } from '../../middleware/rateLimit.middleware';
// apply export-specific rate limiter
router.get('/export', authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN), exportRateLimit, AuditExportController.exportAuditCsv);

export default router;
