import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as InventoryController from './inventory.controller';
import { createInventorySchema, getInventorySchema, updateInventorySchema } from './inventory.schema';

const router = Router();

router.get('/', validate(getInventorySchema), InventoryController.getInventoryItems);
router.get('/stats', InventoryController.getStats);
router.get('/:id', InventoryController.getInventoryItem);
router.post(
  '/',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  validate(createInventorySchema),
  InventoryController.createInventoryItem
);
router.patch(
  '/:id',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  validate(updateInventorySchema),
  InventoryController.updateInventoryItem
);
router.delete(
  '/:id',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  InventoryController.deleteInventoryItem
);

export default router;