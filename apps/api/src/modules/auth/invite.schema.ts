import { z } from 'zod';

export const createInviteSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    role: z.enum(['RESIDENT', 'MANAGER']).default('RESIDENT'),
    flatNumber: z.string().optional(),
    block: z.string().optional(),
    message: z.string().max(500).optional(),
  }),
});

export const acceptInviteSchema = z.object({
  body: z.object({
    token: z.string().min(1, 'Invite token required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must contain uppercase letter')
      .regex(/[0-9]/, 'Must contain a number')
      .regex(/[^A-Za-z0-9]/, 'Must contain special character'),
    firstName: z.string().min(2).max(50),
    lastName: z.string().min(2).max(50),
    phone: z.string().optional(),
  }),
});

export const revokeInviteSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid invite ID'),
  }),
});

export const listInvitesSchema = z.object({
  query: z.object({
    status: z.enum(['PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED']).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});
