import { Role } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/db';
import { AppError } from './errorHandler';

interface AuthPayload {
  id: string;
  email: string;
  role: Role;
  tenantId: string | null;
}

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  // Support both Authorization header (Bearer) and HttpOnly cookie named 'accessToken'
  const authHeader = req.headers.authorization;
  let token: string | undefined;

  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken as string;
  }

  if (!token) return next(new AppError('Authentication required', 401));

  try {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) return next(new AppError('JWT secret is not configured', 500));

    const payload = jwt.verify(token, jwtSecret) as AuthPayload;
    req.user = {
      id: payload.id,
      email: payload.email,
      role: payload.role,
      tenantId: payload.tenantId,
    };
    req.tenantId = payload.tenantId ?? undefined;

    // Fetch tenant plan for feature flag checks
    if (payload.tenantId) {
      prisma.tenant.findUnique({
        where: { id: payload.tenantId },
        select: { plan: true, settings: true },
      }).then((tenant) => {
        if (tenant) {
          (req as Request & { tenantPlan?: string }).tenantPlan = tenant.plan;
          (req as Request & { tenantSettings?: Record<string, unknown> }).tenantSettings = tenant.settings as Record<string, unknown>;
        }
      }).catch(() => {});
    }

    next();
  } catch {
    return next(new AppError('Invalid or expired token', 401));
  }
};

// Optional authentication: attempts to populate req.user if an access token is present,
// but does NOT return 401 when no token is provided. Useful for routes that can be
// accessed anonymously but should still resolve tenant from token when present.
export const optionalAuthenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  let token: string | undefined;

  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken as string;
  }

  if (!token) return next();

  try {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) return next();
    const payload = jwt.verify(token, jwtSecret) as AuthPayload;
    req.user = {
      id: payload.id,
      email: payload.email,
      role: payload.role,
      tenantId: payload.tenantId,
    };
    req.tenantId = payload.tenantId ?? undefined;
    return next();
  } catch {
    // If token invalid, ignore and continue as anonymous
    return next();
  }
};

export const authorize = (...roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError('Authentication required', 401));
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Insufficient permissions', 403));
    }
    next();
  };
};
