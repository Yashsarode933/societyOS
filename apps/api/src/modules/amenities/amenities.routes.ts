import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as AmenitiesController from './amenities.controller';
import { bookAmenitySchema, createAmenitySchema, updateAmenitySchema } from './amenities.schema';

const router = Router();

router.get('/', AmenitiesController.getAmenities);
router.get('/bookings', AmenitiesController.getBookings);
router.get('/availability', AmenitiesController.checkAvailability);
router.post(
  '/',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  validate(createAmenitySchema),
  AmenitiesController.createAmenity
);
router.post('/book', validate(bookAmenitySchema), AmenitiesController.bookAmenity);
router.patch(
  '/:amenityId',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  validate(updateAmenitySchema),
  AmenitiesController.updateAmenity
);
router.delete(
  '/:amenityId',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  AmenitiesController.deleteAmenity
);
router.patch('/bookings/:bookingId/cancel', AmenitiesController.cancelBooking);

export default router;

