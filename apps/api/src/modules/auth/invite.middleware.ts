import { NextFunction, Request, Response } from 'express';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';

interface TenantSettings {
  inviteOnly?: boolean;
}

export const enforceInviteOnlyRegistration = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const { inviteToken, tenantSlug } = req.body;

    // If invite token is already provided, skip check
    if (inviteToken) {
      next();
      return;
    }

    // Get tenant settings
    const tenant = await prisma.tenant.findUnique({
      where: { slug: tenantSlug },
      select: { settings: true },
    });

    if (!tenant) {
      throw new AppError('Society not found', 404);
    }

    const settings = tenant.settings as TenantSettings | null;

    // Check if invite-only is enabled
    if (settings?.inviteOnly === true) {
      throw new AppError(
        'This society requires an invitation to register. Please contact your administrator for an invite link.',
        403
      );
    }

    next();
  } catch (err) {
    next(err);
  }
};
