import { z } from 'zod';

export const createPollSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(200),
    description: z.string().max(1000).optional(),
    expiresAt: z.string().datetime().optional(),
    options: z.array(z.string().min(1)).min(2, 'At least 2 options required'),
  }),
});

export const createVoteSchema = z.object({
  body: z.object({
    optionId: z.string().uuid('Valid option ID required'),
  }),
});

export const updatePollSchema = z.object({
  body: z.object({
    isActive: z.boolean().optional(),
    expiresAt: z.string().datetime().optional(),
  }),
});