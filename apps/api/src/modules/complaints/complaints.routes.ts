import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as ComplaintsController from './complaints.controller';
import {
  createComplaintSchema,
  updateComplaintStatusSchema,
} from './complaints.schema';

const router = Router();

router.get('/', ComplaintsController.getComplaints);
router.post('/', validate(createComplaintSchema), ComplaintsController.createComplaint);
router.patch(
  '/:complaintId/status',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  validate(updateComplaintStatusSchema),
  ComplaintsController.updateStatus
);

export default router;
