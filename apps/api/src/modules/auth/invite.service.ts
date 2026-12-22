import { InviteStatus, Role } from '@prisma/client';
import crypto from 'crypto';
import { prisma } from '../../config/db';
import { getFrontendUrl } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';
import { cacheOTP } from './token.service';
import { sendInviteEmail } from '../notifications/email.templates';

const INVITE_EXPIRY_DAYS = 7;

export const createInvite = async (
  email: string,
  tenantId: string,
  invitedById: string,
  role: Role = 'RESIDENT',
  flatNumber?: string,
  block?: string,
  message?: string
) => {
  // Check if user already exists in this tenant
  const existingUser = await prisma.user.findUnique({
    where: { email_tenantId: { email, tenantId } },
  });
  if (existingUser) throw new AppError('User already exists in this society', 409);

  // Check if invite already exists and is still pending
  const existingInvite = await prisma.invite.findFirst({
    where: { email, tenantId, status: InviteStatus.PENDING },
  });
  if (existingInvite) throw new AppError('Pending invite already exists for this email', 409);

  // Check member limit
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
  });
  if (!tenant) throw new AppError('Society not found', 404);

  const memberCount = await prisma.user.count({
    where: { tenantId, isActive: true },
  });
  if (memberCount >= tenant.maxMembers) {
    throw new AppError('Society has reached maximum member limit', 403);
  }

  // Generate secure token
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + INVITE_EXPIRY_DAYS);

  const invite = await prisma.invite.create({
    data: {
      email,
      tenantId,
      invitedById,
      role,
      flatNumber,
      block,
      token,
      expiresAt,
    },
    include: {
      tenant: { select: { name: true, slug: true } },
    },
  });

  // Store token in Redis for quick validation
  await cacheOTP(`invite:${token}`, JSON.stringify({
    id: invite.id,
    email: invite.email,
    tenantId,
    role,
  }), INVITE_EXPIRY_DAYS * 24 * 60 * 60);

  // Send invite email
  try {
    await sendInviteEmail(
      email,
      invitedById,
      invite.tenant.name,
      token,
      message,
      tenantId
    );
  } catch (e) {
    // Email failed but invite continues
  }

  // Return invite URL for development (if email fails, user can still use the URL)
  const response: { id: string; email: string; expiresAt: Date; inviteUrl?: string } = {
    id: invite.id,
    email: invite.email,
    expiresAt: invite.expiresAt,
  };
  if (process.env.NODE_ENV !== 'production') {
    response.inviteUrl = `${getFrontendUrl()}/invites/accept?token=${token}`;
  }
  return response;
};

export const acceptInvite = async (
  token: string,
  password: string,
  firstName: string,
  lastName: string,
  phone?: string
) => {
  // Find the invite
  const invite = await prisma.invite.findUnique({
    where: { token },
    include: { tenant: true },
  });

  if (!invite) throw new AppError('Invalid invite token', 400);
  if (invite.status !== InviteStatus.PENDING) {
    throw new AppError('Invite is no longer valid', 400);
  }
  if (invite.expiresAt < new Date()) {
    await prisma.invite.update({
      where: { id: invite.id },
      data: { status: InviteStatus.EXPIRED },
    });
    throw new AppError('Invite has expired', 400);
  }

  // Create the user
  const hashedPassword = await import('bcryptjs').then(bcrypt => bcrypt.hash(password, 12));

  const user = await prisma.user.create({
    data: {
      email: invite.email,
      password: hashedPassword,
      firstName,
      lastName,
      phone,
      tenantId: invite.tenantId,
      role: invite.role,
      flatNumber: invite.flatNumber,
      block: invite.block,
      isEmailVerified: true,
    },
  });

  // Update invite
  await prisma.invite.update({
    where: { id: invite.id },
    data: {
      status: InviteStatus.ACCEPTED,
      invitedUserId: user.id,
    },
  });

  return { userId: user.id, tenant: invite.tenant!, email: invite.email };
};

export const listInvites = async (
  tenantId: string,
  options?: {
    status?: InviteStatus;
    page?: number;
    limit?: number;
  }
) => {
  const page = options?.page ?? 1;
  const limit = options?.limit ?? 20;
  const skip = (page - 1) * limit;

  const where: { tenantId: string; status?: InviteStatus } = { tenantId };
  if (options?.status) where.status = options.status;

  const [invites, total] = await Promise.all([
    prisma.invite.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        invitedBy: { select: { firstName: true, lastName: true, email: true } },
        invitedUser: { select: { firstName: true, lastName: true } },
      },
    }),
    prisma.invite.count({ where }),
  ]);

  return {
    invites,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  };
};

export const revokeInvite = async (id: string, tenantId: string) => {
  const invite = await prisma.invite.findUnique({
    where: { id },
  });

  if (!invite) throw new AppError('Invite not found', 404);
  if (invite.tenantId !== tenantId) throw new AppError('Unauthorized', 403);
  if (invite.status !== InviteStatus.PENDING) {
    throw new AppError('Only pending invites can be revoked', 400);
  }

  await prisma.invite.update({
    where: { id },
    data: { status: InviteStatus.REVOKED },
  });

  await cacheOTP(`invite:${invite.token}`, 'revoked', 60);
};

export const resendInvite = async (id: string, tenantId: string) => {
  const invite = await prisma.invite.findUnique({
    where: { id },
    include: { tenant: { select: { name: true, slug: true } } },
  });

  if (!invite) throw new AppError('Invite not found', 404);
  if (invite.tenantId !== tenantId) throw new AppError('Unauthorized', 403);
  if (invite.status !== InviteStatus.PENDING) {
    throw new AppError('Only pending invites can be resent', 400);
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + INVITE_EXPIRY_DAYS);

  const updatedInvite = await prisma.invite.update({
    where: { id },
    data: { expiresAt },
  });

  await sendInviteEmail(
    invite.email,
    invite.invitedById,
    invite.tenant!.name,
    updatedInvite.token,
    undefined,
    invite.tenantId
  );

  return { id: updatedInvite.id, expiresAt: updatedInvite.expiresAt };
};
