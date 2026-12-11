import type { CreateDocumentDto, UpdateDocumentDto } from '@societyos/types';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as DocumentsService from './documents.service';

export const createDocument = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user || !req.tenantId) throw new AppError('Authentication required', 401);
    const payload = req.body as CreateDocumentDto;
    const doc = await DocumentsService.createDocument({
      name: payload.name,
      description: payload.description,
      fileUrl: payload.fileUrl,
      fileType: payload.fileType,
      fileSize: payload.fileSize,
      tenantId: req.tenantId,
      uploadedById: req.user.id,
      category: payload.category,
      isPublic: payload.isPublic,
    });
    res.status(201).json(successResponse('Document created', doc));
  } catch (err) {
    next(err);
  }
};

export const listDocuments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const page = req.query.page ? Number(req.query.page) : undefined;
    const limit = req.query.limit ? Number(req.query.limit) : undefined;
    const category = req.query.category as string | undefined;

    const result = await DocumentsService.getDocuments(req.tenantId, { category, page, limit }, {
      id: req.user?.id,
      role: req.user?.role,
    });

    res.json(
      successResponse('Documents fetched', result.documents, {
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

export const getDocument = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Document id is required', 400);

    const doc = await DocumentsService.getDocumentById(id, req.tenantId);

    // if doc is not public, ensure requester has access
    if (!doc.isPublic) {
      if (!req.user) throw new AppError('Authentication required', 401);
      const allowedRoles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER'];
      if (!allowedRoles.includes(req.user.role) && req.user.id !== doc.uploadedById) {
        throw new AppError('Insufficient permissions', 403);
      }
    }

    res.json(successResponse('Document fetched', doc));
  } catch (err) {
    next(err);
  }
};

export const updateDocument = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user || !req.tenantId) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Document id is required', 400);

    const updated = await DocumentsService.updateDocument(
      id,
      req.tenantId,
      req.body as UpdateDocumentDto,
      req.user.id
    );
    res.json(successResponse('Document updated', updated));
  } catch (err) {
    next(err);
  }
};

export const deleteDocument = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user || !req.tenantId) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Document id is required', 400);

    await DocumentsService.deleteDocument(id, req.tenantId, req.user.id);
    res.json(successResponse('Document deleted', null));
  } catch (err) {
    next(err);
  }
};
