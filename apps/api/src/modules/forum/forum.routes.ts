import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as ForumController from './forum.controller';
import { createPostSchema, createReplySchema } from './forum.schema';

const router = Router();

router.get('/', ForumController.getPosts);
router.post('/', validate(createPostSchema), ForumController.createPost);
router.get('/:id', ForumController.getPost);
router.post('/:id/replies', validate(createReplySchema), ForumController.createReply);
router.delete(
  '/:id',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  ForumController.deletePost
);
router.delete(
  '/replies/:id',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  ForumController.deleteReply
);

export default router;