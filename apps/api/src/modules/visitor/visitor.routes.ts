import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as VisitorController from './visitor.controller';
import { createVisitorSchema, updateVisitorSchema } from './visitor.schema';

const router = Router();

router.get('/', VisitorController.getVisitors);
router.post('/', validate(createVisitorSchema), VisitorController.createVisitor);
router.patch(
  '/:id',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN, Role.RESIDENT),
  validate(updateVisitorSchema),
  VisitorController.updateVisitor
);
router.delete(
  '/:id',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  VisitorController.deleteVisitor
);

export default router;