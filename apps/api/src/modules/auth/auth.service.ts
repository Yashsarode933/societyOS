import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { recordAudit } from '../audit/auditLog.service';
import {
  cacheOTP,
  deleteOTP,
  generateAccessToken,
  generateRefreshToken,
  readOTP,
  revokeAllUserTokens,
  revokeRefreshToken,
  verifyOTP,
  verifyRefreshToken,
} from './token.service';
import {
  sendPasswordResetEmail,
  sendWelcomeEmail,
} from '../notifications/email.templates';

export const registerUser = async (data: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  tenantSlug: string;
  flatNumber?: string;
  block?: string;
}) => {
  const tenant = await prisma.tenant.findUnique({
    where: { slug: data.tenantSlug },
  });

  if (!tenant) throw new AppError('Society not found', 404);
  if (tenant.status === 'SUSPENDED') {
    throw new AppError('Society account is suspended', 403);
  }

  const existingUser = await prisma.user.findUnique({
    where: { email_tenantId: { email: data.email, tenantId: tenant.id } },
  });
  if (existingUser) throw new AppError('Email already registered in this society', 409);

  const memberCount = await prisma.user.count({
    where: { tenantId: tenant.id, isActive: true },
  });
  if (memberCount >= tenant.maxMembers) {
    throw new AppError('Society has reached maximum member limit', 403);
  }

  const hashedPassword = await bcrypt.hash(data.password, 12);
  const user = await prisma.user.create({
    data: {
      email: data.email,
      password: hashedPassword,
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      flatNumber: data.flatNumber,
      block: data.block,
      tenantId: tenant.id,
      role: Role.RESIDENT,
    },
  });

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  await cacheOTP(`email:${user.id}`, otp, 600);
  await sendWelcomeEmail(user.email, user.firstName, otp);

  return { userId: user.id, message: 'Registration successful. Please verify your email.' };
};

export const loginUser = async (data: {
  email: string;
  password: string;
  tenantSlug: string;
}) => {
  const tenant = await prisma.tenant.findUnique({
    where: { slug: data.tenantSlug },
  });
  if (!tenant) throw new AppError('Society not found', 404);

  const user = await prisma.user.findUnique({
    where: { email_tenantId: { email: data.email, tenantId: tenant.id } },
  });

  if (!user?.password) throw new AppError('Invalid credentials', 401);
  if (!user.isActive) throw new AppError('Account is deactivated', 403);

  const isValidPassword = await bcrypt.compare(data.password, user.password);
  if (!isValidPassword) throw new AppError('Invalid credentials', 401);

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const accessToken = generateAccessToken({
    id: user.id,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
  });
  const refreshToken = await generateRefreshToken(user.id);

  await recordAudit({
    tenantId: user.tenantId,
    userId: user.id,
    action: 'LOGIN',
    entity: 'User',
    entityId: user.id,
  });

  const { password: _password, ...userWithoutPassword } = user;
  return { accessToken, refreshToken, user: userWithoutPassword, tenant };
};

export const refreshAccessToken = async (refreshToken: string) => {
  const stored = await verifyRefreshToken(refreshToken);
  const { user } = stored;

  await revokeRefreshToken(refreshToken);
  const accessToken = generateAccessToken({
    id: user.id,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
  });
  const newRefreshToken = await generateRefreshToken(user.id);

  return { accessToken, refreshToken: newRefreshToken };
};

export const logoutUser = async (refreshToken: string, userId: string, tenantId: string) => {
  await revokeRefreshToken(refreshToken);
  await recordAudit({
    tenantId,
    userId,
    action: 'LOGOUT',
    entity: 'User',
    entityId: userId,
  });
};

export const verifyEmail = async (userId: string, otp: string) => {
  const isValid = await verifyOTP(`email:${userId}`, otp);
  if (!isValid) throw new AppError('Invalid or expired OTP', 400);

  await prisma.user.update({
    where: { id: userId },
    data: { isEmailVerified: true },
  });
};

export const forgotPassword = async (email: string, tenantSlug: string) => {
  const tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
  if (!tenant) return;

  const user = await prisma.user.findUnique({
    where: { email_tenantId: { email, tenantId: tenant.id } },
  });
  if (!user) return;

  const resetToken = crypto.randomBytes(32).toString('hex');
  await cacheOTP(`reset:${resetToken}`, user.id, 3600);
  await sendPasswordResetEmail(email, user.firstName, resetToken);
};

export const resetPassword = async (token: string, newPassword: string) => {
  const userId = await readOTP(`reset:${token}`);
  if (!userId) throw new AppError('Invalid or expired reset token', 400);

  await deleteOTP(`reset:${token}`);
  const hashedPassword = await bcrypt.hash(newPassword, 12);

  const user = await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
    select: { id: true, tenantId: true },
  });

  await revokeAllUserTokens(userId);

  await recordAudit({
    tenantId: user.tenantId,
    userId: user.id,
    action: 'PASSWORD_RESET',
    entity: 'User',
    entityId: user.id,
  });
};

