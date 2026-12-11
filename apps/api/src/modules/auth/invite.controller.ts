import { NextFunction, Request, Response } from 'express';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as InviteService from './invite.service';
import { Role, InviteStatus } from '@prisma/client';
import { recordAudit } from '../audit/auditLog.service';

export const createInvite = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    if (!req.user.tenantId) throw new AppError('Tenant required', 400);

    // Only managers and admins can send invites
    if (req.user.role === 'RESIDENT') {
      throw new AppError('Residents cannot send invites', 403);
    }

    const result = await InviteService.createInvite(
      req.body.email,
      req.user.tenantId,
      req.user.id,
      req.body.role as Role,
      req.body.flatNumber,
      req.body.block,
      req.body.message
    );

    await recordAudit({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: 'INVITE_CREATE',
      entity: 'Invite',
      entityId: result.id,
      newValue: { email: req.body.email, role: req.body.role },
    });

    res.status(201).json(successResponse('Invite sent successfully', result));
  } catch (err) {
    next(err);
  }
};

export const acceptInvite = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await InviteService.acceptInvite(
      req.body.token,
      req.body.password,
      req.body.firstName,
      req.body.lastName,
      req.body.phone
    );

    await recordAudit({
      tenantId: result.tenant.id,
      userId: result.userId,
      action: 'INVITE_ACCEPT',
      entity: 'Invite',
      newValue: { email: result.email ?? 'accepted' },
    });

    res.json(successResponse('Invite accepted successfully', result));
  } catch (err) {
    next(err);
  }
};

export const listInvites = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    if (!req.user.tenantId) throw new AppError('Tenant required', 400);

    const status = req.query.status as any;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await InviteService.listInvites(req.user.tenantId, {
      status,
      page,
      limit,
    });

    res.json(successResponse('Invites retrieved', result));
  } catch (err) {
    next(err);
  }
};

export const revokeInvite = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    if (!req.user.tenantId) throw new AppError('Tenant required', 400);

    if (req.user.role === 'RESIDENT') {
      throw new AppError('Residents cannot revoke invites', 403);
    }

    const inviteId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    await InviteService.revokeInvite(inviteId, req.user.tenantId);

    await recordAudit({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: 'INVITE_REVOKE',
      entity: 'Invite',
      entityId: inviteId,
    });

    res.json(successResponse('Invite revoked successfully'));
  } catch (err) {
    next(err);
  }
};

export const resendInvite = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    if (!req.user.tenantId) throw new AppError('Tenant required', 400);

    if (req.user.role === 'RESIDENT') {
      throw new AppError('Residents cannot resend invites', 403);
    }

    const inviteId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await InviteService.resendInvite(inviteId, req.user.tenantId);
    res.json(successResponse('Invite resent successfully', result));
  } catch (err) {
    next(err);
  }
};

export const validateInvite = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = Array.isArray(req.params.token) ? req.params.token[0] : req.params.token;
    const invite = await prisma.invite.findUnique({
      where: { token },
      include: { tenant: { select: { name: true, slug: true } } },
    });

    if (!invite) {
      throw new AppError('Invalid invite token', 400);
    }

    if (invite.status !== InviteStatus.PENDING) {
      throw new AppError('Invite is no longer valid', 400);
    }

    if (invite.expiresAt < new Date()) {
      throw new AppError('Invite has expired', 400);
    }

    res.json(
      successResponse('Valid invite', {
        email: invite.email,
        tenantName: invite.tenant?.name,
        tenantSlug: invite.tenant?.slug,
        role: invite.role,
      })
    );
  } catch (err) {
    next(err);
  }
};
