import { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../../config/db';
import redis from '../../config/redis';
import { AppError } from '../../middleware/errorHandler';

interface TokenPayload {
  id: string;
  email: string;
  role: Role;
  tenantId: string | null;
}

export const generateAccessToken = (payload: TokenPayload): string => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) throw new AppError('JWT secret is not configured', 500);

  return jwt.sign(payload, jwtSecret, {
    expiresIn: (process.env.JWT_EXPIRES_IN || '15m') as jwt.SignOptions['expiresIn'],
  });
};

export const generateRefreshToken = async (userId: string): Promise<string> => {
  const token = uuidv4();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await prisma.refreshToken.create({
    data: { token, userId, expiresAt },
  });

  return token;
};

export const verifyRefreshToken = async (token: string) => {
  const stored = await prisma.refreshToken.findUnique({
    where: { token },
    include: { user: { include: { tenant: true } } },
  });

  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  return stored;
};

export const revokeRefreshToken = async (token: string) => {
  await prisma.refreshToken.update({
    where: { token },
    data: { revokedAt: new Date() },
  });
};

export const revokeAllUserTokens = async (userId: string) => {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
};

export const cacheOTP = async (key: string, value: string, ttlSeconds = 600) => {
  await redis.setex(`otp:${key}`, ttlSeconds, value);
};

export const readOTP = async (key: string): Promise<string | null> => {
  return redis.get(`otp:${key}`);
};

export const deleteOTP = async (key: string) => {
  await redis.del(`otp:${key}`);
};

export const verifyOTP = async (key: string, value: string): Promise<boolean> => {
  const stored = await readOTP(key);
  if (!stored || stored !== value) return false;
  await deleteOTP(key);
  return true;
};

