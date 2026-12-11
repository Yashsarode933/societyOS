import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as MaintenanceController from './maintenance.controller';
import { createMaintenanceSchema } from './maintenance.schema';

const router = Router();

router.get('/', MaintenanceController.getMaintenances);
router.post('/', validate(createMaintenanceSchema), MaintenanceController.createMaintenance);
router.patch(
  '/:id',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  MaintenanceController.updateMaintenance
);
router.post('/:id/comments', MaintenanceController.addComment);

export default router;
