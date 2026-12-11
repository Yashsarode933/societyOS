import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as PollController from './poll.controller';
import { createPollSchema, createVoteSchema, updatePollSchema } from './poll.schema';

const router = Router();

router.get('/', PollController.getPolls);
router.post('/', authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN), validate(createPollSchema), PollController.createPoll);
router.get('/:id', PollController.getPoll);
router.post('/:id/vote', validate(createVoteSchema), PollController.createVote);
router.patch(
  '/:id',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  validate(updatePollSchema),
  PollController.updatePoll
);
router.delete(
  '/:id',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  PollController.deletePoll
);

export default router;