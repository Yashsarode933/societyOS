import { Role } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as VisitorService from './visitor.service';
import { prisma } from '../../config/db';

const canManageVisitors = (role: Role) =>
  role === Role.MANAGER || role === Role.ADMIN || role === Role.SUPER_ADMIN;

export const createVisitor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    if (
      req.user.role === Role.RESIDENT
        ? req.body.hostId !== req.user.id
        : !canManageVisitors(req.user.role)
    ) {
      throw new AppError('Insufficient permissions', 403);
    }

    const visitor = await VisitorService.createVisitor(
      req.tenantId,
      {
        name: req.body.name,
        phone: req.body.phone,
        email: req.body.email,
        purpose: req.body.purpose,
        vehicleNo: req.body.vehicleNo,
        photoUrl: req.body.photoUrl,
        hostId: req.body.hostId,
      },
      req.user.id
    );
    res.status(201).json(successResponse('Visitor registered', visitor));
  } catch (err) {
    next(err);
  }
};

export const getVisitors = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenantId = req.tenantId;
    const user = req.user;
    if (!tenantId || !user) {
      return next(new AppError('Authentication required', 401));
    }
    if (user.role !== Role.RESIDENT && !canManageVisitors(user.role)) {
      throw new AppError('Insufficient permissions', 403);
    }

    const result = await VisitorService.getVisitors(
      tenantId,
      {
        status: req.query.status as any,
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        hostId: user.role === Role.RESIDENT ? user.id : req.query.hostId as string | undefined,
        date: req.query.date as string | undefined,
      }
    );

    res.json(
      successResponse('Visitors fetched', result.visitors, {
        page: result.page || 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
        total: result.total,
        totalPages: result.totalPages,
      })
    );
  } catch (err) {
    next(err);
  }
};

export const updateVisitor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Visitor ID is required', 400);

    const tenantId = req.tenantId;

    // Verify visitor ownership for residents
    const visitor = await prisma.visitor.findFirst({
      where: { id },
      select: { hostId: true },
    });
    if (!visitor) throw new AppError('Visitor not found', 404);

    if (
      req.user.role === Role.RESIDENT &&
      visitor.hostId !== req.user.id
    ) {
      throw new AppError('You can only update visitors for your host ID', 403);
    }

    const updatedVisitor = await VisitorService.updateVisitor(
      id,
      tenantId,
      {
        status: req.body.status,
        checkOutAt: req.body.checkOutAt ? new Date(req.body.checkOutAt) : undefined,
      },
      req.user.id
    );
    res.json(successResponse('Visitor updated', updatedVisitor));
  } catch (err) {
    next(err);
  }
};

export const deleteVisitor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Visitor ID is required', 400);
    await VisitorService.deleteVisitor(id, req.tenantId, req.user.id);
    res.json(successResponse('Visitor deleted'));
  } catch (err) {
    next(err);
  }
};