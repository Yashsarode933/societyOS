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
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json(
      successResponse('Login successful', {
        accessToken: result.accessToken,
        user: result.user,
        tenant: result.tenant,
      })
    );
  } catch (err) {
    next(err);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies?.refreshToken ?? req.body?.refreshToken;
    if (!token || typeof token !== 'string') {
      throw new AppError('Refresh token required', 400);
    }

    const result = await AuthService.refreshAccessToken(token);
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    res.json(successResponse('Token refreshed', { accessToken: result.accessToken }));
  } catch (err) {
    next(err);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies?.refreshToken ?? req.body?.refreshToken;
    if (token && typeof token === 'string' && req.user?.id && req.user?.tenantId) {
      await AuthService.logoutUser(token, req.user.id, req.user.tenantId);
    }
    res.clearCookie('refreshToken');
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
        tenantId: true,
        tenant: { select: { name: true, slug: true, logoUrl: true } },
      },
    });

    res.json(successResponse('User profile', user));
  } catch (err) {
    next(err);
  }
};

