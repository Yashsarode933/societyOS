import { SecurityPatrolStatus } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as PatrolService from './patrol.service';

export const createPatrol = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const patrol = await PatrolService.createPatrol(req.tenantId, req.body, req.user.id);
    res.status(201).json(successResponse('Patrol created', patrol));
  } catch (err) {
    next(err);
  }
};

export const getPatrols = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const result = await PatrolService.getPatrols(req.tenantId, {
      status: req.query.status as SecurityPatrolStatus | undefined,
      guardId: req.query.guardId as string | undefined,
      date: req.query.date as string | undefined,
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
    });

    res.json(
      successResponse('Patrols fetched', result.patrols, {
        page: result.page,
        limit: req.query.limit ? Number(req.query.limit) : 20,
        total: result.total,
        totalPages: result.totalPages,
      })
    );
  } catch (err) {
    next(err);
  }
};

export const getPatrol = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Patrol ID is required', 400);
    const patrol = await PatrolService.getPatrolById(id, req.tenantId);
    res.json(successResponse('Patrol fetched', patrol));
  } catch (err) {
    next(err);
  }
};

export const updatePatrol = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Patrol ID is required', 400);
    const patrol = await PatrolService.updatePatrol(id, req.tenantId, req.body, req.user.id);
    res.json(successResponse('Patrol updated', patrol));
  } catch (err) {
    next(err);
  }
};

export const deletePatrol = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Patrol ID is required', 400);
    await PatrolService.deletePatrol(id, req.tenantId, req.user.id);
    res.json(successResponse('Patrol deleted', null));
  } catch (err) {
    next(err);
  }
};

export const getStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const stats = await PatrolService.getPatrolStats(req.tenantId);
    res.json(successResponse('Patrol stats fetched', stats));
  } catch (err) {
    next(err);
  }
};