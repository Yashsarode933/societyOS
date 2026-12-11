import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as AnalyticsService from './analytics.service';
import * as UsageService from './usage.service';

export const getTenantAnalytics = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const analytics = await AnalyticsService.getTenantAnalytics(req.tenantId);
    res.json(successResponse('Tenant analytics fetched', analytics));
  } catch (err) {
    next(err);
  }
};

export const getSuperAnalytics = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const analytics = await AnalyticsService.getSuperAdminAnalytics();
    res.json(successResponse('Platform analytics fetched', analytics));
  } catch (err) {
    next(err);
  }
};

export const getTenantUsage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const usage = await UsageService.getTenantUsage(req.tenantId);
    res.json(successResponse('Tenant usage fetched', usage));
  } catch (err) {
    next(err);
  }
};

export const getAllTenantsUsage = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const usage = await UsageService.getAllTenantsUsage();
    res.json(successResponse('All tenants usage fetched', usage));
  } catch (err) {
    next(err);
  }
};
