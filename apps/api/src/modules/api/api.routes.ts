import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createApiKeySchema } from './api.schema';
import * as ApiController from './api.controller';

const router = Router();

// Authenticated endpoints (for management UI)
router.post(
  '/keys',
  authenticate,
  authorize('MANAGER', 'ADMIN', 'SUPER_ADMIN'),
  validate(createApiKeySchema),
  ApiController.createApiKey
);

router.get(
  '/keys',
  authenticate,
  authorize('MANAGER', 'ADMIN', 'SUPER_ADMIN'),
  ApiController.getApiKeys
);

router.delete(
  '/keys/:keyId',
  authenticate,
  authorize('MANAGER', 'ADMIN', 'SUPER_ADMIN'),
  ApiController.deleteApiKey
);

export default router;
