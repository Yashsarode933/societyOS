import { z } from 'zod';

export const createApiKeySchema = z.object({
  body: z.object({
    name: z.string().min(1).max(120),
    expiresInDays: z.number().int().positive().optional(),
  }),
});
