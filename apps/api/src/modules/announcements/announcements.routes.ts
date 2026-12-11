import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as AnnouncementsController from './announcements.controller';
import { createAnnouncementSchema, updateAnnouncementSchema, listAnnouncementsSchema } from './announcements.schema';

const router = Router();

// GET /api/announcements - list
router.get('/', validate(listAnnouncementsSchema), AnnouncementsController.listAnnouncements);

// POST /api/announcements - create (manager+)
router.post('/', authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN), validate(createAnnouncementSchema), AnnouncementsController.createAnnouncement);

// GET /api/announcements/:id - get single
router.get('/:id', AnnouncementsController.getAnnouncement);

// PATCH /api/announcements/:id - update (manager+)
router.patch('/:id', authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN), validate(updateAnnouncementSchema), AnnouncementsController.updateAnnouncement);

// DELETE /api/announcements/:id - delete (manager+)
router.delete('/:id', authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN), AnnouncementsController.deleteAnnouncement);

export default router;
