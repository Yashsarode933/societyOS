import { z } from 'zod';

export const updateProfileSchema = z.object({
  body: z.object({
    firstName: z.string().min(2).max(50).optional(),
    lastName: z.string().min(2).max(50).optional(),
    phone: z.string().optional(),
    avatarUrl: z.string().url().optional(),

    // Address details
    flatNumber: z.string().optional(),
    block: z.string().optional(),
    floor: z.number().int().positive().optional(),

    // Emergency contact
    emergencyContactName: z.string().max(100).optional(),
    emergencyContactPhone: z.string().optional(),
    emergencyContactRelation: z.string().max(50).optional(),

    // Vehicle details
    vehicleMake: z.string().max(50).optional(),
    vehicleModel: z.string().max(50).optional(),
    vehicleNumber: z.string().max(20).optional(),
    vehicleColor: z.string().max(30).optional(),
  }),
});

export const getUserProfileSchema = z.object({
  params: z.object({
    id: z.string().uuid().optional(),
  }),
});

export const listMembersSchema = z.object({
  query: z.object({
    search: z.string().optional(),
    role: z.enum(['RESIDENT', 'MANAGER', 'ADMIN']).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});
