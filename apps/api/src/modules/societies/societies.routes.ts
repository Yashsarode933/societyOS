import { Role } from '@prisma/client';
import { NextFunction, Request, Response, Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { resolveTenant } from '../../middleware/tenant.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as SocietiesController from './societies.controller';
import { createSocietySchema, updateSocietySchema } from './societies.schema';

const router = Router();

// SUPER_ADMIN only – list and create societies
router.get('/', authenticate, authorize(Role.SUPER_ADMIN), SocietiesController.getAllSocieties);
router.post(
  '/',
  authenticate,
  authorize(Role.SUPER_ADMIN),
  validate(createSocietySchema),
  SocietiesController.createSociety
);

// Tenant-scoped stats & members – must be registered before /:slug
router.get('/stats', authenticate, resolveTenant, SocietiesController.getStats);
router.get(
  '/members',
  authenticate,
  resolveTenant,
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  SocietiesController.getMembers
);

// Public read (needed for login page slug resolution) — no sensitive data exposed
router.get('/:slug', SocietiesController.getBySlug);

// Get current tenant's subscription details (for billing portal)
router.get(
  '/me',
  authenticate,
  resolveTenant,
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  SocietiesController.getCurrentTenant
);

router.patch(
  '/:tenantId',
  authenticate,
  authorize(Role.SUPER_ADMIN),
  validate(updateSocietySchema),
  SocietiesController.updateSociety
);

// Update own tenant branding (managers can update their own society)
router.patch(
  '/me/branding',
  authenticate,
  resolveTenant,
  authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN),
  validate(updateSocietySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    // Override tenantId with the authenticated user's tenant
    if (req.tenantId) {
      (req.params as Record<string, string>).tenantId = req.tenantId;
    }
    return SocietiesController.updateSociety(req, res, next);
  }
);

export default router;
