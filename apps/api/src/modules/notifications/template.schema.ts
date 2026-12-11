import { z } from 'zod';
import { EmailTemplateType } from '@prisma/client';

export const emailTemplateSchema = z.object({
  params: z.object({
    type: z.enum([
      'WELCOME',
      'PASSWORD_RESET',
      'PAYMENT_REMINDER',
      'PAYMENT_RECEIPT',
      'INVITE',
      'ANNOUNCEMENT',
    ] as const),
  }),
  body: z.object({
    name: z.string().min(1, 'Template name is required').max(100),
    subject: z.string().min(1, 'Subject is required').max(200),
    htmlContent: z.string().min(1, 'Content is required'),
    variables: z.array(z.string()).optional(),
  }),
});

export const previewTemplateSchema = z.object({
  params: z.object({
    type: z.enum([
      'WELCOME',
      'PASSWORD_RESET',
      'PAYMENT_REMINDER',
      'PAYMENT_RECEIPT',
      'INVITE',
      'ANNOUNCEMENT',
    ] as const),
  }),
  body: z.object({
    name: z.string().optional(),
    subject: z.string().optional(),
    htmlContent: z.string().optional(),
  }).optional(),
});

export const getTemplateSchema = z.object({
  params: z.object({
    type: z.enum([
      'WELCOME',
      'PASSWORD_RESET',
      'PAYMENT_REMINDER',
      'PAYMENT_RECEIPT',
      'INVITE',
      'ANNOUNCEMENT',
    ] as const),
  }),
});
