import { z } from 'zod';

const subscriptionPlanSchema = z.enum(['FREE', 'BASIC', 'PRO', 'ENTERPRISE']);

export const generateDuesSchema = z.object({
  body: z.object({
    month: z.number().int().min(1).max(12),
    year: z.number().int().min(2020).max(2200),
    amount: z.number().positive(),
  }),
});

export const createOrderSchema = z.object({
  body: z.object({
    paymentId: z.string().uuid(),
  }),
});

export const verifyPaymentSchema = z.object({
  body: z.object({
    razorpayOrderId: z.string().min(1),
    razorpayPaymentId: z.string().min(1),
    signature: z.string().min(1),
  }),
});

export const updateSubscriptionSchema = z.object({
  body: z.object({
    plan: subscriptionPlanSchema,
    maxMembers: z.number().int().positive().optional(),
    cancelAtPeriodEnd: z.boolean().optional(),
  }),
});

// Customer billing portal schemas
export const subscriptionCheckoutSchema = z.object({
  body: z.object({
    plan: subscriptionPlanSchema.refine((val) => val !== 'FREE', {
      message: 'Free plan cannot be purchased',
    }),
  }),
});

export const verifySubscriptionSchema = z.object({
  body: z.object({
    razorpayOrderId: z.string().min(1),
    razorpayPaymentId: z.string().min(1),
    signature: z.string().min(1),
  }),
});
