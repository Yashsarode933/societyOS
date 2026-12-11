import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as ApiService from './api.service';

export const createApiKey = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context required', 400);
    if (!req.user?.id) throw new AppError('User context required', 400);

    const { name, expiresInDays } = req.body;
    const apiKey = await ApiService.generateApiKey(req.tenantId, req.user.id, name, expiresInDays);

    res.status(201).json(successResponse('API key created', apiKey));
  } catch (err) {
    next(err);
  }
};

export const getApiKeys = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context required', 400);

    const keys = await ApiService.listApiKeys(req.tenantId);
    res.json(successResponse('API keys fetched', keys));
  } catch (err) {
    next(err);
  }
};

export const deleteApiKey = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context required', 400);

    const { keyId } = req.params;
    if (typeof keyId !== 'string') throw new AppError('keyId is required', 400);

    const result = await ApiService.revokeApiKey(req.tenantId, keyId);
    res.json(successResponse('API key revoked', result));
  } catch (err) {
    next(err);
  }
};
