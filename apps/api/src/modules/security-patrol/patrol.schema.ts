import { z } from 'zod';

export const createPatrolSchema = z.object({
  body: z.object({
    guardId: z.string().uuid(),
    date: z.string().datetime(),
    shift: z.enum(['DAY', 'NIGHT', 'WEEKEND']).optional(),
    route: z.string().optional(),
    notes: z.string().max(1000).optional(),
  }),
});

export const updatePatrolSchema = z.object({
  body: z.object({
    status: z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'MISSED']).optional(),
    checkInAt: z.string().datetime().optional(),
    checkOutAt: z.string().datetime().optional(),
    notes: z.string().max(1000).optional(),
    route: z.string().optional(),
  }),
});

export const getPatrolsSchema = z.object({
  query: z.object({
    status: z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'MISSED']).optional(),
    guardId: z.string().uuid().optional(),
    date: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});