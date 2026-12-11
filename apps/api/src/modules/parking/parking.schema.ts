import { z } from 'zod';

export const createParkingSlotSchema = z.object({
  body: z.object({
    slotNumber: z.string().min(1, 'Slot number is required'),
    type: z.enum(['RESIDENT', 'VISITOR', 'HANDICAPPED', 'TWO_WHEELER']).optional(),
  }),
});

export const assignSlotSchema = z.object({
  body: z.object({
    slotId: z.string().uuid('Valid slot ID required'),
    vehicleMake: z.string().optional(),
    vehicleModel: z.string().optional(),
    vehicleNumber: z.string().optional(),
  }),
});

export const releaseSlotSchema = z.object({
  body: z.object({
    slotId: z.string().uuid('Valid slot ID required'),
  }),
});