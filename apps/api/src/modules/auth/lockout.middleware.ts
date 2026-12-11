import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import logger from '../../config/logger';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 30;

interface LockoutRecord {
  failedAttempts: number;
  firstFailedAt: number;
  lockedUntil?: number;
}

// In-memory cache for lockout tracking (in production, use Redis)
const lockoutCache = new Map<string, LockoutRecord>();

export const checkAccountLockout = async (
  identifier: string,
  type: 'email' | 'mfa'
): Promise<void> => {
  const cacheKey = `${type}:${identifier}`;
  const cached = lockoutCache.get(cacheKey);

  if (cached?.lockedUntil && Date.now() < cached.lockedUntil) {
    const remainingMinutes = Math.ceil((cached.lockedUntil - Date.now()) / 60000);
    throw new AppError(
      `Account temporarily locked. Try again in ${remainingMinutes} minutes.`,
      429
    );
  }
};

export const recordFailedAttempt = async (
  identifier: string,
  type: 'email' | 'mfa'
): Promise<void> => {
  const cacheKey = `${type}:${identifier}`;
  const now = Date.now();

  const existing = lockoutCache.get(cacheKey) || {
    failedAttempts: 0,
    firstFailedAt: now,
  };

  existing.failedAttempts += 1;

  if (existing.failedAttempts >= MAX_FAILED_ATTEMPTS) {
    existing.lockedUntil = now + LOCKOUT_DURATION_MINUTES * 60 * 1000;
    logger.warn({
      message: 'Account locked due to failed attempts',
      identifier,
      type,
      attempts: existing.failedAttempts,
    });
  }

  lockoutCache.set(cacheKey, existing);

  // In production: store in Redis with TTL
  // await redis.set(cacheKey, JSON.stringify(existing), 'EX', 3600);
};

export const clearFailedAttempts = (identifier: string, type: 'email' | 'mfa'): void => {
  const cacheKey = `${type}:${identifier}`;
  lockoutCache.delete(cacheKey);
};

// Middleware for login endpoint
export const loginLockoutMiddleware = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const { email } = req.body;
    if (email) {
      await checkAccountLockout(email, 'email');
    }
  } catch (err) {
    next(err);
    return;
  }
  next();
};

// Middleware for MFA verify-login endpoint
export const mfaLockoutMiddleware = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const { mfaToken } = req.body;
    if (mfaToken) {
      const redis = (await import('../../config/redis')).default;
      const stored = await redis.get(`mfa:login:${mfaToken}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        const email = parsed.email;
        if (email) {
          await checkAccountLockout(email, 'mfa');
        }
      }
    }
  } catch (err) {
    next(err);
    return;
  }
  next();
};
