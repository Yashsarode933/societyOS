import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as PatrolController from './patrol.controller';
import { createPatrolSchema, getPatrolsSchema, updatePatrolSchema } from './patrol.schema';

const router = Router();

router.get('/', validate(getPatrolsSchema), PatrolController.getPatrols);
router.get('/stats', PatrolController.getStats);
router.get('/:id', PatrolController.getPatrol);
router.post(
  '/',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  validate(createPatrolSchema),
  PatrolController.createPatrol
);
router.patch(
  '/:id',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  validate(updatePatrolSchema),
  PatrolController.updatePatrol
);
router.delete(
  '/:id',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  PatrolController.deletePatrol
);

export default router;