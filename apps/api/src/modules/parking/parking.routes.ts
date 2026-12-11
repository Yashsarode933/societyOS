import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as ParkingController from './parking.controller';
import { createParkingSlotSchema, assignSlotSchema, releaseSlotSchema } from './parking.schema';

const router = Router();

router.get('/', ParkingController.getParkingSlots);
router.post('/', authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN), validate(createParkingSlotSchema), ParkingController.createParkingSlot);
router.post('/assign', validate(assignSlotSchema), ParkingController.assignParkingSlot);
router.post('/release', validate(releaseSlotSchema), ParkingController.releaseParkingSlot);
router.delete(
  '/:id',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  ParkingController.deleteParkingSlot
);

export default router;