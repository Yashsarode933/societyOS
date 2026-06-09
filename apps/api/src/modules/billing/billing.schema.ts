import { z } from 'zod';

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

