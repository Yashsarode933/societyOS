import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as SocietiesService from './societies.service';

export const createSociety = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenant = await SocietiesService.createSociety(req.body);
    res.status(201).json(successResponse('Society created', tenant));
  } catch (err) {
    next(err);
  }
};

export const getAllSocieties = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const result = await SocietiesService.getAllSocieties(page, limit);
    res.json(
      successResponse('Societies fetched', result.tenants, {
        page: result.page,
        limit,
        total: result.total,
        totalPages: result.totalPages,
      })
    );
  } catch (err) {
    next(err);
  }
};

export const getBySlug = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { slug } = req.params;
    if (typeof slug !== 'string') throw new AppError('Slug is required', 400);
    const tenant = await SocietiesService.getSocietyBySlug(slug);
    res.json(successResponse('Society fetched', tenant));
  } catch (err) {
    next(err);
  }
};

export const updateSociety = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Support both explicit tenantId param and authenticated user's tenant
    const tenantId = (req.params.tenantId as string) || req.tenantId;
    if (typeof tenantId !== 'string') throw new AppError('tenantId is required', 400);
    const tenant = await SocietiesService.updateSociety(tenantId, req.body);
    res.json(successResponse('Society updated', tenant));
  } catch (err) {
    next(err);
  }
};

export const getMembers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const members = await SocietiesService.getTenantMembers(req.tenantId);
    res.json(successResponse('Members fetched', members));
  } catch (err) {
    next(err);
  }
};

export const getStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) {
      throw new AppError('Tenant context is required', 400);
    }
    const stats = await SocietiesService.getSocietyStats(req.tenantId);
    res.json(successResponse('Society stats fetched', stats));
  } catch (err) {
    next(err);
  }
};

export const getCurrentTenant = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) {
      throw new AppError('Tenant context is required', 400);
    }
    const tenant = await SocietiesService.getCurrentTenantSubscription(req.tenantId);
    res.json(successResponse('Tenant subscription fetched', tenant));
  } catch (err) {
    next(err);
  }
};
