import { NextFunction, Request, Response } from 'express';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import { recordAudit } from '../audit/auditLog.service';

export const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const tenantId = req.user.tenantId;
    if (!tenantId) throw new AppError('Tenant required', 400);

    const updateData: Record<string, any> = {};
    const allowedFields = [
      'firstName', 'lastName', 'phone', 'avatarUrl',
      'flatNumber', 'block', 'floor',
      'emergencyContactName', 'emergencyContactPhone', 'emergencyContactRelation',
      'vehicleMake', 'vehicleModel', 'vehicleNumber', 'vehicleColor',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatarUrl: true,
        role: true,
        flatNumber: true,
        block: true,
        floor: true,
        emergencyContactName: true,
        emergencyContactPhone: true,
        emergencyContactRelation: true,
        vehicleMake: true,
        vehicleModel: true,
        vehicleNumber: true,
        vehicleColor: true,
        isEmailVerified: true,
      },
    });

    await recordAudit({
      tenantId: tenantId,
      userId: req.user.id,
      action: 'PROFILE_UPDATE',
      entity: 'User',
      entityId: req.user.id,
      newValue: updateData,
    });

    res.json(successResponse('Profile updated successfully', updatedUser));
  } catch (err) {
    next(err);
  }
};

export const getProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);

    // If ID provided, only managers+ can view other profiles
    const paramId = req.params.id;
    const userIdParam = Array.isArray(paramId) ? paramId[0] ?? undefined : paramId;
    if (userIdParam && userIdParam !== req.user.id) {
      if (req.user.role === 'RESIDENT') {
        throw new AppError('Can only view own profile', 403);
      }
    }

    const userId = userIdParam || req.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatarUrl: true,
        role: true,
        flatNumber: true,
        block: true,
        floor: true,
        emergencyContactName: true,
        emergencyContactPhone: true,
        emergencyContactRelation: true,
        vehicleMake: true,
        vehicleModel: true,
        vehicleNumber: true,
        vehicleColor: true,
        isEmailVerified: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });

    if (!user) throw new AppError('User not found', 404);

    res.json(successResponse('User profile', user));
  } catch (err) {
    next(err);
  }
};

export const listMembers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const tenantId = req.user.tenantId;
    if (!tenantId) throw new AppError('Tenant required', 400);

    // Only managers and admins can list members
    if (req.user.role === 'RESIDENT') {
      throw new AppError('Residents cannot view member list', 403);
    }

    const pageParam = req.query.page;
    const limitParam = req.query.limit;
    const page = typeof pageParam === 'string' ? parseInt(pageParam) : 1;
    const limit = typeof limitParam === 'string' ? parseInt(limitParam) : 20;
    const skip = (page - 1) * limit;

    const where: Record<string, any> = { tenantId };

    const searchParam = req.query.search;
    if (searchParam && typeof searchParam === 'string') {
      where.OR = [
        { firstName: { contains: searchParam, mode: 'insensitive' } },
        { lastName: { contains: searchParam, mode: 'insensitive' } },
        { email: { contains: searchParam, mode: 'insensitive' } },
        { flatNumber: { contains: searchParam, mode: 'insensitive' } },
      ];
    }

    const roleParam = req.query.role;
    if (roleParam && typeof roleParam === 'string') {
      where.role = roleParam;
    }

    const [members, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          avatarUrl: true,
          role: true,
          flatNumber: true,
          block: true,
          floor: true,
          isActive: true,
          isEmailVerified: true,
          createdAt: true,
          lastLoginAt: true,
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json(
      successResponse('Members retrieved', {
        members,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      })
    );
  } catch (err) {
    next(err);
  }
};
