import { z } from 'zod';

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
  }),
});

