import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as NotificationService from './notification.service';

export const getMyNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || !req.tenantId) throw new AppError('Authentication required', 401);
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 20;

    const result = await NotificationService.getUserNotifications(
      req.user.id,
      req.tenantId,
      page,
      limit
    );

    res.json(
      successResponse('Notifications fetched', result.notifications, {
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

export const markAllRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user || !req.tenantId) throw new AppError('Authentication required', 401);
    await NotificationService.markAllRead(req.user.id, req.tenantId);
    res.json(successResponse('Notifications marked as read'));
  } catch (err) {
    next(err);
  }
};

