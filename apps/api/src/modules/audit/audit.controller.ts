import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as AuditService from './audit.service';

export const listAuditLogs = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // tenantId may be undefined for SUPER_ADMIN wanting platform-wide view
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    if (Number.isNaN(page) || page < 1) throw new AppError('Invalid page', 400);
    if (Number.isNaN(limit) || limit < 1 || limit > 200) throw new AppError('Invalid limit', 400);

    const filters: any = {};
    if (req.query.action) filters.action = String(req.query.action);
    if (req.query.entity) filters.entity = String(req.query.entity);
    if (req.query.userId) filters.userId = String(req.query.userId);
    if (req.query.from) filters.from = new Date(String(req.query.from));
    if (req.query.to) filters.to = new Date(String(req.query.to));

    // For non-super-admins, restrict to their tenant
    const requesterRole = req.user?.role;
    const tenantId = requesterRole === 'SUPER_ADMIN' ? (req.query.tenantId as string | undefined) : req.tenantId;

    const result = await AuditService.queryAuditLogs(tenantId, { page, limit }, filters);

    res.json(successResponse('Audit logs fetched', result.logs, {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: result.totalPages,
    }));
  } catch (err) {
    next(err);
  }
};
