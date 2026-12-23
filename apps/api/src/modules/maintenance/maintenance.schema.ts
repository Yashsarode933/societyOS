import { z } from 'zod';

const createMaintenanceBodySchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  category: z.enum(['PLUMBING', 'ELECTRICAL', 'CARPENTRY', 'HVAC', 'PAINTING', 'OTHER']).default('OTHER'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  flatNumber: z.string().optional(),
  imageUrls: z.array(z.string()).optional(),
});

export const createMaintenanceSchema = z.object({
  body: createMaintenanceBodySchema,
});

const updateMaintenanceBodySchema = z.object({
  title: z.string().min(1, 'Title is required').optional(),
  description: z.string().min(1, 'Description is required').optional(),
  category: z.enum(['PLUMBING', 'ELECTRICAL', 'CARPENTRY', 'HVAC', 'PAINTING', 'OTHER']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED']).optional(),
  assignedToId: z.string().optional().nullable(),
  rejectReason: z.string().optional(),
});

export const updateMaintenanceSchema = z.object({
  body: updateMaintenanceBodySchema,
});

export type CreateMaintenanceInput = z.infer<typeof createMaintenanceBodySchema>;
export type UpdateMaintenanceInput = z.infer<typeof updateMaintenanceBodySchema>;
