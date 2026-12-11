import { z } from 'zod';

export const createPaymentPlanSchema = z.object({
  body: z.object({
    userId: z.string().uuid().optional(),
    title: z.string().min(1, 'Title is required').max(200),
    description: z.string().max(1000).optional(),
    totalAmount: z.number().positive('Amount must be positive'),
    totalInstallments: z.number().min(2, 'At least 2 installments required'),
    dueDate: z.string().datetime().optional(),
  }),
});

export const payInstallmentSchema = z.object({
  body: z.object({
    planId: z.string().uuid('Valid plan ID required'),
  }),
});