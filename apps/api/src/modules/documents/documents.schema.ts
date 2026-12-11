import { z } from 'zod';

export const createDocumentSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(200),
    description: z.string().max(2000).optional(),
    fileUrl: z.string().url(),
    fileType: z.string().min(1).max(100),
    fileSize: z.number().int().nonnegative(),
    category: z.string().max(80).optional(),
    isPublic: z.boolean().optional(),
  }),
});

export const updateDocumentSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(200).optional(),
    description: z.string().max(2000).optional(),
    category: z.string().max(80).optional(),
    isPublic: z.boolean().optional(),
  }),
});

export const listDocumentsSchema = z.object({
  query: z.object({
    category: z.string().optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
  }),
});