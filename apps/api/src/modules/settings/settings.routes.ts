import { Router } from 'express';
import { validate } from '../../middleware/validate.middleware';
import { updateTenantSettingsSchema } from '../auth/settings.schema';
import { getTenantSettings, updateTenantSettings } from '../auth/settings.controller';

const router = Router();

// Tenant settings endpoints (managers+ only) - mounted at /api/settings with middleware in app.ts
router.get('/', getTenantSettings);
router.patch('/', validate(updateTenantSettingsSchema), updateTenantSettings);

export default router;
