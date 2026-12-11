import { MaintenanceStatus, MaintenanceCategory, MaintenancePriority } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as MaintenanceService from './maintenance.service';

export const createMaintenance = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const maintenance = await MaintenanceService.createMaintenance(
      req.tenantId,
      {
        title: req.body.title,
        description: req.body.description,
        category: req.body.category,
        priority: req.body.priority,
        imageUrls: req.body.imageUrls,
      },
      req.user.id
    );
    res.status(201).json(successResponse('Maintenance request created', maintenance));
  } catch (err) {
    next(err);
  }
};

export const getMaintenances = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenantId = req.tenantId;
    const user = req.user;
    if (!tenantId || !user) {
      return next(new AppError('Authentication required', 401));
    }
    const result = await MaintenanceService.getMaintenances(
      tenantId,
      {
        status: req.query.status as MaintenanceStatus | undefined,
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        userId: user.role === 'RESIDENT' ? user.id : undefined,
        assignedToId: req.query.assignedToId as string | undefined,
      }
    );

    res.json(
      successResponse('Maintenance requests fetched', result.maintenances, {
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

export const updateMaintenance = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Maintenance ID is required', 400);
    const maintenance = await MaintenanceService.updateMaintenance(
      id,
      req.tenantId,
      {
        status: req.body.status,
        assignedToId: req.body.assignedToId,
        rejectReason: req.body.rejectReason,
      },
      req.user.id
    );
    res.json(successResponse('Maintenance request updated', maintenance));
  } catch (err) {
    next(err);
  }
};

export const addComment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Maintenance ID is required', 400);

    const comment = await MaintenanceService.addComment(
      id,
      req.tenantId,
      req.body.content,
      req.user.id
    );
    res.status(201).json(successResponse('Comment added', comment));
  } catch (err) {
    next(err);
  }
};
