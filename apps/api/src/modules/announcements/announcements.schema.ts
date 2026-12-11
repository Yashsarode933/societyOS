import { z } from 'zod';

export const createAnnouncementSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(200),
    content: z.string().min(1).max(5000),
    isPinned: z.boolean().optional(),
    expiresAt: z.string().optional(),
  }),
});

export const updateAnnouncementSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(200).optional(),
    content: z.string().min(1).max(5000).optional(),
    isPinned: z.boolean().optional(),
    expiresAt: z.string().optional(),
  }),
});

export const listAnnouncementsSchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    onlyActive: z.string().optional(),
  }),
});