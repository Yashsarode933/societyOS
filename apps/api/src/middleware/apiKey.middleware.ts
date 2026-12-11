import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { prisma } from '../config/db';
import { AppError } from './errorHandler';
import { getEffectiveFeatures } from '../utils/features';

// Extend Request type to include apiKeyId
declare module 'express' {
  interface Request {
    apiKeyId?: string;
  }
}

// API key authentication middleware for public API endpoints
export const apiKeyAuth = async (req: Request, res: Response, next: NextFunction) => {
  const apiKey = req.headers['x-api-key'] as string | undefined;

  if (!apiKey) {
    throw new AppError('API key required', 401);
  }

  // Hash the API key to compare with stored hash
  const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex');

  const keyRecord = await prisma.apiKey.findUnique({
    where: { key: keyHash },
    include: {
      tenant: {
        select: {
          id: true,
          plan: true,
          status: true,
          settings: true,
        },
      },
    },
  });

  if (!keyRecord) {
    throw new AppError('Invalid API key', 401);
  }

  // Check if key is expired
  if (keyRecord.expiresAt && keyRecord.expiresAt < new Date()) {
    throw new AppError('API key expired', 401);
  }

  // Check if tenant is active and has API access feature
  if (keyRecord.tenant.status !== 'ACTIVE') {
    throw new AppError('Tenant account inactive', 403);
  }

  const features = getEffectiveFeatures(keyRecord.tenant.plan, keyRecord.tenant.settings as Record<string, unknown> | undefined);
  if (!features.apiAccess) {
    throw new AppError('API access requires ENTERPRISE plan', 402);
  }

  // Attach tenant context to request
  req.tenantId = keyRecord.tenantId;
  req.apiKeyId = keyRecord.id;

  // Update last used timestamp
  await prisma.apiKey.update({
    where: { id: keyRecord.id },
    data: { lastUsedAt: new Date() },
  });

  next();
};
