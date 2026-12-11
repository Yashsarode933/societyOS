import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as ComplaintsController from './complaints.controller';
import * as ComplaintsExportController from './complaints.export';
import {
  createComplaintSchema,
  updateComplaintStatusSchema,
  addComplaintCommentSchema,
} from './complaints.schema';
import { exportRateLimit } from '../../middleware/rateLimit.middleware';

const router = Router();

router.get('/', ComplaintsController.getComplaints);
router.post('/', validate(createComplaintSchema), ComplaintsController.createComplaint);
router.get('/:complaintId/comments', ComplaintsController.getComments);
router.post(
  '/:complaintId/comments',
  validate(addComplaintCommentSchema),
  ComplaintsController.addComment
);
router.patch(
  '/:complaintId/status',
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  validate(updateComplaintStatusSchema),
  ComplaintsController.updateStatus
);
router.get('/export', authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN), exportRateLimit, ComplaintsExportController.exportComplaintsCsv);

export default router;
