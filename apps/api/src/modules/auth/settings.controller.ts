import { NextFunction, Request, Response } from 'express';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';

export const getTenantSettings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // For SUPER_ADMIN without tenant context, return empty settings
    if (!req.tenantId && req.user?.role === 'SUPER_ADMIN') {
      return res.json(
        successResponse('Tenant settings fetched', {
          inviteOnly: false,
          featureFlags: {},
        })
      );
    }
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);

    const tenant = await prisma.tenant.findUnique({
      where: { id: req.tenantId },
      select: { settings: true },
    });

    if (!tenant) throw new AppError('Tenant not found', 404);

    const settings = tenant.settings as { inviteOnly?: boolean; featureFlags?: Record<string, boolean> } | null;
    res.json(
      successResponse('Tenant settings fetched', {
        inviteOnly: settings?.inviteOnly ?? false,
        featureFlags: settings?.featureFlags ?? {},
      })
    );
  } catch (err) {
    next(err);
  }
};

export const updateTenantSettings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);

    // For SUPER_ADMIN, they need to provide tenantId in body or we can't update settings
    const tenantIdToUse = req.body.tenantId || req.tenantId;

    if (!tenantIdToUse) throw new AppError('Tenant context is required', 400);

    // Only MANAGER and above can update settings
    if (req.user.role !== 'MANAGER' && req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      throw new AppError('Insufficient permissions', 403);
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantIdToUse },
      select: { settings: true },
    });

    if (!tenant) throw new AppError('Tenant not found', 404);

    const currentSettings = (tenant.settings as { inviteOnly?: boolean; featureFlags?: Record<string, boolean> } | null) || {};
    const newSettings = {
      ...currentSettings,
      ...req.body,
    };

    const updated = await prisma.tenant.update({
      where: { id: tenantIdToUse },
      data: { settings: newSettings },
      select: { settings: true },
    });

    res.json(
      successResponse('Tenant settings updated', {
        inviteOnly: (updated.settings as any)?.inviteOnly ?? false,
        featureFlags: (updated.settings as any)?.featureFlags ?? {},
      })
    );
  } catch (err) {
    next(err);
  }
};
