import { NextFunction, Request, Response } from 'express';
import { successResponse } from '../../utils/apiResponse';
import { AppError } from '../../middleware/errorHandler';
import * as WebhookService from './webhook.service';
import { WebhookEvent } from '@prisma/client';

export const listWebhooks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);

    const webhooks = await WebhookService.getWebhooks(req.tenantId);
    res.json(successResponse('Webhooks fetched', webhooks));
  } catch (err) {
    next(err);
  }
};

export const createWebhook = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    if (!req.user) throw new AppError('Authentication required', 401);

    // Only MANAGER and above can manage webhooks
    if (req.user.role !== 'MANAGER' && req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      throw new AppError('Insufficient permissions', 403);
    }

    const { url, events } = req.body;
    const webhook = await WebhookService.createWebhook({
      tenantId: req.tenantId,
      url,
      events,
    });

    res.status(201).json(successResponse('Webhook created', webhook));
  } catch (err) {
    next(err);
  }
};

export const updateWebhook = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    if (!req.user) throw new AppError('Authentication required', 401);

    // Only MANAGER and above can manage webhooks
    if (req.user.role !== 'MANAGER' && req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      throw new AppError('Insufficient permissions', 403);
    }

    const id = req.params.id as string;
    const { url, events, isActive } = req.body;
    const eventsArray = events ? (Array.isArray(events) ? events : [events]) : undefined;

    const webhook = await WebhookService.updateWebhook(id, req.tenantId, {
      url,
      events: eventsArray,
      isActive,
    });

    res.json(successResponse('Webhook updated', webhook));
  } catch (err) {
    next(err);
  }
};

export const deleteWebhook = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    if (!req.user) throw new AppError('Authentication required', 401);

    // Only MANAGER and above can manage webhooks
    if (req.user.role !== 'MANAGER' && req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      throw new AppError('Insufficient permissions', 403);
    }

    const id = req.params.id as string;
    await WebhookService.deleteWebhook(id, req.tenantId);
    res.json(successResponse('Webhook deleted'));
  } catch (err) {
    next(err);
  }
};

export const listDeliveries = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    if (!req.user) throw new AppError('Authentication required', 401);

    const options = {
      webhookId: req.query.webhookId as string,
      event: req.query.event as WebhookEvent,
      success: req.query.success === 'true' ? true : req.query.success === 'false' ? false : undefined,
      limit: req.query.limit ? Number(req.query.limit) : 20,
      page: req.query.page ? Number(req.query.page) : 1,
    };

    const result = await WebhookService.getWebhookDeliveries(req.tenantId, options);
    res.json(successResponse('Deliveries fetched', result.deliveries, {
      page: result.page,
      limit: options.limit,
      total: result.total,
      totalPages: result.totalPages,
    }));
  } catch (err) {
    next(err);
  }
};
