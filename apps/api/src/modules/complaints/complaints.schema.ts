import { z } from 'zod';

export const createComplaintSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(150),
    description: z.string().min(10).max(5000),
    category: z.string().min(2).max(80),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    imageUrls: z.array(z.string().url()).max(10).optional(),
  }),
});

export const updateComplaintStatusSchema = z.object({
  body: z.object({
    status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED']),
    assignedToId: z.string().uuid().optional(),
    comment: z.string().min(1).max(1500).optional(),
  }),
});

export const addComplaintCommentSchema = z.object({
  body: z.object({
    content: z.string().min(1).max(1500),
  }),
});

