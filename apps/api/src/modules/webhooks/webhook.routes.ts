import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as WebhookController from './webhook.controller';
import { createWebhookSchema, updateWebhookSchema, deleteWebhookSchema, getDeliveriesSchema } from './webhook.schema';

const router = Router();

// Webhooks CRUD
router.get('/', authenticate, WebhookController.listWebhooks);
router.post('/', authenticate, validate(createWebhookSchema), WebhookController.createWebhook);
router.patch('/:id', authenticate, validate(updateWebhookSchema), WebhookController.updateWebhook);
router.delete('/:id', authenticate, validate(deleteWebhookSchema), WebhookController.deleteWebhook);

// Webhook deliveries log
router.get('/deliveries', authenticate, validate(getDeliveriesSchema), WebhookController.listDeliveries);

export default router;
