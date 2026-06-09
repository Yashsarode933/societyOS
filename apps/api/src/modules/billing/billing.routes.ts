import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as BillingController from './billing.controller';
import {
  createOrderSchema,
  generateDuesSchema,
  verifyPaymentSchema,
} from './billing.schema';

const router = Router();

router.get('/my', BillingController.getHistory);
router.get(
  '/revenue-stats',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  BillingController.getRevenueStats
);
router.post(
  '/generate-dues',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  validate(generateDuesSchema),
  BillingController.generateMonthlyDues
);
router.post('/create-order', validate(createOrderSchema), BillingController.createOrder);
router.post('/verify', validate(verifyPaymentSchema), BillingController.verifyPayment);

export default router;

