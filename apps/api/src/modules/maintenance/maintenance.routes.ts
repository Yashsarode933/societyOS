import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as MaintenanceController from './maintenance.controller';
import { createMaintenanceSchema, updateMaintenanceSchema } from './maintenance.schema';

const router = Router();

router.get('/', MaintenanceController.getMaintenances);
router.post('/', validate(createMaintenanceSchema), MaintenanceController.createMaintenance);
router.patch(
  '/:id',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  validate(updateMaintenanceSchema),
  MaintenanceController.updateMaintenance
);
router.post('/:id/comments', MaintenanceController.addComment);

export default router;
