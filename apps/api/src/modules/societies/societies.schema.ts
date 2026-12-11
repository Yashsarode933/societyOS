import { z } from 'zod';

const tenantStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'TRIAL', 'CANCELLED']);
const subscriptionPlanSchema = z.enum(['FREE', 'BASIC', 'PRO', 'ENTERPRISE']);

export const createSocietySchema = z.object({
  body: z.object({
    name: z.string().min(2).max(120),
    slug: z
      .string()
      .min(3)
      .max(80)
      .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, hyphen'),
    address: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    pincode: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    status: tenantStatusSchema.optional(),
    plan: subscriptionPlanSchema.optional(),
    maxMembers: z.number().int().positive().optional(),
  }),
});

export const updateSocietySchema = z.object({
  body: z.object({
    name: z.string().min(2).max(120).optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    pincode: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    logoUrl: z.string().url().optional(),
    status: tenantStatusSchema.optional(),
    plan: subscriptionPlanSchema.optional(),
    maxMembers: z.number().int().positive().optional(),
    // Branding
    primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Must be a valid hex color').optional(),
    secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Must be a valid hex color').optional(),
    customDomain: z.string().optional(),
    // Currency
    currency: z.enum(['INR', 'USD', 'EUR', 'GBP', 'AUD']).optional(),
  }),
});
