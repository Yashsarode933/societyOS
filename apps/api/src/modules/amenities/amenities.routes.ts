import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as AmenitiesController from './amenities.controller';
import { bookAmenitySchema, createAmenitySchema } from './amenities.schema';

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
router.patch('/bookings/:bookingId/cancel', AmenitiesController.cancelBooking);

export default router;

