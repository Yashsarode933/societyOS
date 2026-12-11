import { z } from 'zod';

export const ForumCategoryEnum = z.enum(['GENERAL', 'HELP', 'ANNOUNCEMENT', 'SUGGESTION']);

export const createPostSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required').max(200),
    content: z.string().min(1, 'Content is required').max(5000),
    category: ForumCategoryEnum.optional(),
  }),
});

export const createReplySchema = z.object({
  body: z.object({
    content: z.string().min(1, 'Content is required').max(2000),
  }),
});