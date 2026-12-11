import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as NotificationsController from './notifications.controller';
import * as TemplateController from './template.controller';
import { emailTemplateSchema, previewTemplateSchema, getTemplateSchema } from './template.schema';

const router = Router();

// Notification endpoints
router.get('/', authenticate, NotificationsController.getMyNotifications);
router.patch('/read-all', authenticate, NotificationsController.markAllRead);

// Email template endpoints
router.get('/templates', authenticate, TemplateController.getTemplates);
router.get('/templates/:type', authenticate, validate(getTemplateSchema), TemplateController.getTemplate);
router.patch(
  '/templates/:type',
  authenticate,
  validate(emailTemplateSchema),
  TemplateController.upsertTemplate
);
router.post(
  '/templates/:type/preview',
  authenticate,
  validate(previewTemplateSchema),
  TemplateController.previewTemplate
);
router.delete(
  '/templates/:type',
  authenticate,
  TemplateController.resetTemplate
);

export default router;
