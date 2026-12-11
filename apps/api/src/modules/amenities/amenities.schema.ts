import { z } from 'zod';

export const createAmenitySchema = z.object({
  body: z.object({
    name: z.string().min(2).max(120),
    description: z.string().optional(),
    capacity: z.number().int().min(1).optional(),
    openTime: z.string().default('06:00').optional(),
    closeTime: z.string().default('22:00').optional(),
    pricePerHour: z.number().min(0).optional(),
    imageUrl: z.string().url().optional(),
  }),
});

export const updateAmenitySchema = z.object({
  body: z.object({
    name: z.string().min(2).max(120).optional(),
    description: z.string().optional(),
    capacity: z.number().int().min(1).optional(),
    openTime: z.string().optional(),
    closeTime: z.string().optional(),
    pricePerHour: z.number().min(0).optional(),
    imageUrl: z.string().url().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const bookAmenitySchema = z.object({
  body: z.object({
    amenityId: z.string().uuid(),
    date: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    notes: z.string().max(1000).optional(),
  }),
});

