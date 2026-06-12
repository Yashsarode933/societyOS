import { z } from 'zod';

export const listAuditSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    action: z.string().optional(),
    entity: z.string().optional(),
    userId: z.string().optional(),
    from: z.string().optional(), // ISO date
    to: z.string().optional(), // ISO date
  }),
});
