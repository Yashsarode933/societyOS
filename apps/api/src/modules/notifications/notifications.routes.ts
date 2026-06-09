import { Router } from 'express';
import * as NotificationsController from './notifications.controller';

const router = Router();

router.get('/', NotificationsController.getMyNotifications);
router.patch('/read-all', NotificationsController.markAllRead);

export default router;

