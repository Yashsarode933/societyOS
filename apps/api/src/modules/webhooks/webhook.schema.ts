import { z } from 'zod';

export const createWebhookSchema = z.object({
  body: z.object({
    url: z.string().url('Invalid URL'),
    events: z.array(z.enum([
      'COMPLAINT_CREATED',
      'COMPLAINT_UPDATED',
      'PAYMENT_COMPLETED',
      'PAYMENT_DUE',
      'BOOKING_CREATED',
      'BOOKING_CONFIRMED',
      'MEMBER_ADDED',
      'MEMBER_REMOVED',
      'ANNOUNCEMENT_PUBLISHED',
    ])).min(1, 'At least one event is required'),
  }),
});

export const updateWebhookSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    url: z.string().url().optional(),
    events: z.array(z.enum([
      'COMPLAINT_CREATED',
      'COMPLAINT_UPDATED',
      'PAYMENT_COMPLETED',
      'PAYMENT_DUE',
      'BOOKING_CREATED',
      'BOOKING_CONFIRMED',
      'MEMBER_ADDED',
      'MEMBER_REMOVED',
      'ANNOUNCEMENT_PUBLISHED',
    ])).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const deleteWebhookSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const getDeliveriesSchema = z.object({
  query: z.object({
    webhookId: z.string().uuid().optional(),
    event: z.enum([
      'COMPLAINT_CREATED',
      'COMPLAINT_UPDATED',
      'PAYMENT_COMPLETED',
      'PAYMENT_DUE',
      'BOOKING_CREATED',
      'BOOKING_CONFIRMED',
      'MEMBER_ADDED',
      'MEMBER_REMOVED',
      'ANNOUNCEMENT_PUBLISHED',
    ]).optional(),
    success: z.coerce.boolean().optional(),
    limit: z.coerce.number().min(1).max(100).optional(),
    page: z.coerce.number().min(1).optional(),
  }),
});
