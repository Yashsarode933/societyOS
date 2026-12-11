import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/db';
import redis from '../config/redis';
import { AppError } from './errorHandler';

export const resolveTenant = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (req.user?.tenantId) {
      req.tenantId = req.user.tenantId;
      return next();
    }

    const tenantSlug = req.headers['x-tenant-slug'];
    if (!tenantSlug || typeof tenantSlug !== 'string') {
      return next();
    }

    const cacheKey = `tenant:slug:${tenantSlug}`;
    const cachedTenantId = await redis.get(cacheKey);
    if (cachedTenantId) {
      req.tenantId = cachedTenantId;
      return next();
    }

    const tenant = await prisma.tenant.findUnique({
      where: { slug: tenantSlug },
      select: { id: true, status: true },
    });

    if (!tenant) throw new AppError('Tenant not found', 404);
    if (tenant.status === 'SUSPENDED') throw new AppError('Account suspended', 403);

    await redis.setex(cacheKey, 300, tenant.id);
    req.tenantId = tenant.id;
    next();
  } catch (err) {
    next(err);
  }
};

