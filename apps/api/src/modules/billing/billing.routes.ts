import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as BillingController from './billing.controller';
import {
  createOrderSchema,
  generateDuesSchema,
  updateSubscriptionSchema,
  verifyPaymentSchema,
  subscriptionCheckoutSchema,
  verifySubscriptionSchema,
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
router.get(
  '/subscriptions',
  authorize(Role.SUPER_ADMIN),
  BillingController.listSubscriptions
);
router.patch(
  '/subscriptions/:tenantId',
  authorize(Role.SUPER_ADMIN),
  validate(updateSubscriptionSchema),
  BillingController.updateSubscription
);

// Customer billing portal routes
router.post(
  '/subscription/checkout',
  validate(subscriptionCheckoutSchema),
  BillingController.createSubscriptionCheckout
);
router.post(
  '/subscription/verify',
  validate(verifySubscriptionSchema),
  BillingController.verifySubscriptionCheckout
);

// Automatic subscription management routes
router.post(
  '/subscription/create',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  validate(subscriptionCheckoutSchema),
  BillingController.createRazorpaySubscription
);
router.post(
  '/subscription/cancel',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  BillingController.cancelSubscription
);

export default router;
