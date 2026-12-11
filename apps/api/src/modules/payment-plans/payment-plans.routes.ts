import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as PaymentPlansController from './payment-plans.controller';
import { createPaymentPlanSchema, payInstallmentSchema } from './payment-plans.schema';

const router = Router();

router.get('/', PaymentPlansController.getPaymentPlans);
router.post(
  '/',
  validate(createPaymentPlanSchema),
  PaymentPlansController.createPaymentPlan
);
router.post(
  '/pay',
  validate(payInstallmentSchema),
  PaymentPlansController.payInstallment
);
router.post(
  '/:id/approve',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  PaymentPlansController.approvePaymentPlan
);
router.post(
  '/:id/cancel',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  PaymentPlansController.cancelPaymentPlan
);

export default router;