import { InventoryStatus } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as InventoryService from './inventory.service';

export const createInventoryItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const item = await InventoryService.createInventoryItem(req.tenantId, req.body, req.user.id);
    res.status(201).json(successResponse('Inventory item created', item));
  } catch (err) {
    next(err);
  }
};

export const getInventoryItems = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const result = await InventoryService.getInventoryItems(req.tenantId, {
      status: req.query.status as InventoryStatus | undefined,
      amenityId: req.query.amenityId as string | undefined,
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
    });

    res.json(
      successResponse('Inventory items fetched', result.items, {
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

export const getInventoryItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Inventory item ID is required', 400);
    const item = await InventoryService.getInventoryItemById(id, req.tenantId);
    res.json(successResponse('Inventory item fetched', item));
  } catch (err) {
    next(err);
  }
};

export const updateInventoryItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Inventory item ID is required', 400);
    const item = await InventoryService.updateInventoryItem(id, req.tenantId, req.body, req.user.id);
    res.json(successResponse('Inventory item updated', item));
  } catch (err) {
    next(err);
  }
};

export const deleteInventoryItem = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Inventory item ID is required', 400);
    await InventoryService.deleteInventoryItem(id, req.tenantId, req.user.id);
    res.json(successResponse('Inventory item deleted', null));
  } catch (err) {
    next(err);
  }
};

export const getStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const stats = await InventoryService.getInventoryStats(req.tenantId);
    res.json(successResponse('Inventory stats fetched', stats));
  } catch (err) {
    next(err);
  }
};