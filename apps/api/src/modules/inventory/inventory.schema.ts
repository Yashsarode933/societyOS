import { z } from 'zod';

export const createInventorySchema = z.object({
  body: z.object({
    amenityId: z.string().uuid().optional(),
    name: z.string().min(2).max(120),
    description: z.string().optional(),
    quantity: z.number().int().min(1).default(1),
    unit: z.string().default('pcs'),
    status: z.enum(['GOOD', 'FAIR', 'POOR', 'MAINTENANCE', 'LOST']).optional(),
    location: z.string().optional(),
    purchaseDate: z.string().datetime().optional(),
    warrantyExpiry: z.string().datetime().optional(),
    nextMaintenance: z.string().datetime().optional(),
    notes: z.string().max(1000).optional(),
  }),
});

export const updateInventorySchema = z.object({
  body: z.object({
    amenityId: z.string().uuid().optional(),
    name: z.string().min(2).max(120).optional(),
    description: z.string().optional(),
    quantity: z.number().int().min(1).optional(),
    unit: z.string().optional(),
    status: z.enum(['GOOD', 'FAIR', 'POOR', 'MAINTENANCE', 'LOST']).optional(),
    location: z.string().optional(),
    purchaseDate: z.string().datetime().optional(),
    warrantyExpiry: z.string().datetime().optional(),
    nextMaintenance: z.string().datetime().optional(),
    notes: z.string().max(1000).optional(),
  }),
});

export const getInventorySchema = z.object({
  query: z.object({
    status: z.enum(['GOOD', 'FAIR', 'POOR', 'MAINTENANCE', 'LOST']).optional(),
    amenityId: z.string().uuid().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});