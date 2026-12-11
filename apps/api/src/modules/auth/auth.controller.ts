import { NextFunction, Request, Response } from 'express';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as AuthService from './auth.service';

export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await AuthService.registerUser(req.body);
    res.status(201).json(successResponse('Registration successful', result));
  } catch (err) {
    next(err);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await AuthService.loginUser(req.body);

    // Clear any failed attempts on successful login
    if (req.body.email) {
      const { clearFailedAttempts } = await import('./lockout.middleware');
      clearFailedAttempts(req.body.email, 'email');
    }

    if (result.mfaRequired) {
      res.json(successResponse('MFA verification required', { mfaRequired: true, mfaToken: result.mfaToken }));
      return;
    }
    // Set refresh token as HttpOnly cookie
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    // Also set access token as short-lived HttpOnly cookie so frontend can rely on cookies
    res.cookie('accessToken', result.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    res.json(
      successResponse('Login successful', {
        accessToken: result.accessToken,
        user: result.user,
        tenant: result.tenant,
      })
    );
  } catch (err) {
    // Record failed attempts on auth errors
    const error = err as any;
    if (error.statusCode === 401 && req.body.email) {
      const { recordFailedAttempt } = await import('./lockout.middleware');
      recordFailedAttempt(req.body.email, 'email').catch(() => {});
    }
    next(err);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tokenRaw = req.cookies?.refreshToken ?? req.body?.refreshToken;
    const token = Array.isArray(tokenRaw) ? tokenRaw[0] : tokenRaw;
    if (!token || typeof token !== 'string') {
      throw new AppError('Refresh token required', 400);
    }

    const result = await AuthService.refreshAccessToken(token as string);
    // Refresh and reset both cookies
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.cookie('accessToken', result.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000,
    });
    res.json(successResponse('Token refreshed', { accessToken: result.accessToken }));
  } catch (err) {
    next(err);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tokenRaw = req.cookies?.refreshToken ?? req.body?.refreshToken;
    const token = Array.isArray(tokenRaw) ? tokenRaw[0] : tokenRaw;
    if (token && typeof token === 'string' && req.user?.id && req.user?.tenantId) {
      await AuthService.logoutUser(token as string, req.user.id, req.user.tenantId);
    }
    res.clearCookie('refreshToken');
    res.clearCookie('accessToken');
    res.json(successResponse('Logged out successfully'));
  } catch (err) {
    next(err);
  }
};

export const verifyEmail = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await AuthService.verifyEmail(req.body.userId, req.body.otp);
    res.json(successResponse('Email verified successfully'));
  } catch (err) {
    next(err);
  }
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await AuthService.forgotPassword(req.body.email, req.body.tenantSlug);
    res.json(successResponse('If account exists, password reset link has been sent'));
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await AuthService.resetPassword(req.body.token, req.body.password);
    res.json(successResponse('Password reset successful'));
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        avatarUrl: true,
        phone: true,
        flatNumber: true,
        block: true,
        floor: true,
        isEmailVerified: true,
        mfaEnabled: true,
        tenantId: true,
        // Emergency contact
        emergencyContactName: true,
        emergencyContactPhone: true,
        emergencyContactRelation: true,
        // Vehicle details
        vehicleMake: true,
        vehicleModel: true,
        vehicleNumber: true,
        vehicleColor: true,
        tenant: { select: { name: true, slug: true, logoUrl: true } },
      },
    });

    res.json(successResponse('User profile', user));
  } catch (err) {
    next(err);
  }
};

export const listSessions = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const sessions = await (await import('./sessions.service')).listSessionsForUser(req.user.id);
    res.json(successResponse('Active sessions', sessions));
  } catch (err) {
    next(err);
  }
};

export const revokeSession = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    const idStr = Array.isArray(id) ? id[0] : id;
    if (!idStr) throw new AppError('Session id required', 400);
    await (await import('./sessions.service')).revokeSession(idStr, req.user.id);
    res.json(successResponse('Session revoked', null));
  } catch (err) {
    next(err);
  }
};

export const getMfaStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const status = await (await import('./mfa.service')).getMfaStatus(req.user.id);
    res.json(successResponse('MFA status', status));
  } catch (err) {
    next(err);
  }
};

export const setupMfa = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const setup = await (await import('./mfa.service')).startMfaSetup(req.user.id, req.user.email);
    res.json(successResponse('MFA setup started', setup));
  } catch (err) {
    next(err);
  }
};

export const confirmMfaSetup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const result = await (await import('./mfa.service')).confirmMfaSetup(req.user.id, req.body.code);
    res.json(successResponse('MFA enabled', result));
  } catch (err) {
    next(err);
  }
};

export const disableMfa = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const result = await (await import('./mfa.service')).disableMfa(
      req.user.id,
      req.body.password,
      req.body.code
    );
    res.json(successResponse('MFA disabled', result));
  } catch (err) {
    next(err);
  }
};

export const regenerateBackupCodes = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const result = await (await import('./mfa.service')).regenerateBackupCodes(
      req.user.id,
      req.body.password,
      req.body.code
    );
    res.json(successResponse('Backup codes regenerated', result));
  } catch (err) {
    next(err);
  }
};

export const verifyMfaLogin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await AuthService.completeMfaLogin(req.body.mfaToken, req.body.code);

    // Clear MFA lockout on success
    if (result.user?.email) {
      const { clearFailedAttempts } = await import('./lockout.middleware');
      clearFailedAttempts(result.user.email, 'mfa');
    }

    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.cookie('accessToken', result.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000,
    });
    res.json(
      successResponse('Login successful', {
        accessToken: result.accessToken,
        user: result.user,
        tenant: result.tenant,
      })
    );
  } catch (err) {
    // Record failed MFA attempts
    const error = err as any;
    if (error.statusCode === 401 && req.body.mfaToken) {
      const redis = (await import('../../config/redis')).default;
      const stored = await redis.get(`mfa:login:${req.body.mfaToken}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        const cacheKey = parsed.email || req.body.mfaToken;
        const { recordFailedAttempt } = await import('./lockout.middleware');
        recordFailedAttempt(cacheKey, 'mfa').catch(() => {});
      }
    }
    next(err);
  }
};
