import { z } from 'zod';

export const createVisitorSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Visitor name is required'),
    phone: z.string().optional(),
    email: z.string().email('Invalid email').optional().or(z.literal('')),
    purpose: z.enum(['GUEST', 'DELIVERY', 'SERVICE', 'OTHER']).default('GUEST'),
    vehicleNo: z.string().optional(),
    photoUrl: z.string().url('Invalid URL').optional().or(z.literal('')),
    hostId: z.string().min(1, 'Host is required'),
  }),
});

export const updateVisitorSchema = z.object({
  body: z.object({
    status: z.enum(['PENDING', 'CHECKED_IN', 'CHECKED_OUT', 'REJECTED']).optional(),
    checkOutAt: z.string().datetime().optional(),
  }),
});

export type CreateVisitorInput = z.infer<typeof createVisitorSchema>;
export type UpdateVisitorInput = z.infer<typeof updateVisitorSchema>;