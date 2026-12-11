import type { CreateAnnouncementDto, UpdateAnnouncementDto } from '@societyos/types';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as AnnouncementsService from './announcements.service';

export const createAnnouncement = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user || !req.tenantId) throw new AppError('Authentication required', 401);
    const payload = req.body as CreateAnnouncementDto;
    const ann = await AnnouncementsService.createAnnouncement({
      title: payload.title,
      content: payload.content,
      tenantId: req.tenantId,
      authorName: `${(req.user as any)?.firstName || ''} ${(req.user as any)?.lastName || ''}`.trim() || req.user.email,
      isPinned: payload.isPinned,
      expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
        createdById: req.user.id,
      });
    res.status(201).json(successResponse('Announcement created', ann));
  } catch (err) {
    next(err);
  }
};

export const listAnnouncements = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const page = req.query.page ? Number(req.query.page) : undefined;
    const limit = req.query.limit ? Number(req.query.limit) : undefined;
    const onlyActive = req.query.onlyActive === '1' || req.query.onlyActive === 'true';

    const result = await AnnouncementsService.listAnnouncements(req.tenantId, { page, limit, onlyActive });
    res.json(
      successResponse('Announcements fetched', result.announcements, {
        page: result.page,
        limit: limit || 20,
        total: result.total,
        totalPages: result.totalPages,
      })
    );
  } catch (err) {
    next(err);
  }
};

export const getAnnouncement = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Announcement id is required', 400);
    const ann = await AnnouncementsService.getAnnouncementById(id, req.tenantId);
    res.json(successResponse('Announcement fetched', ann));
  } catch (err) {
    next(err);
  }
};

export const updateAnnouncement = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user || !req.tenantId) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Announcement id is required', 400);
    const payload = req.body as UpdateAnnouncementDto;
    const updated = await AnnouncementsService.updateAnnouncement(id, req.tenantId, {
      title: payload.title,
      content: payload.content,
      isPinned: payload.isPinned,
      expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
    }, req.user.id);
    res.json(successResponse('Announcement updated', updated));
  } catch (err) {
    next(err);
  }
};

export const deleteAnnouncement = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user || !req.tenantId) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Announcement id is required', 400);
    await AnnouncementsService.deleteAnnouncement(id, req.tenantId, req.user.id);
    res.json(successResponse('Announcement deleted', null));
  } catch (err) {
    next(err);
  }
};
