import { ComplaintPriority, ComplaintStatus } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as ComplaintsService from './complaints.service';

export const createComplaint = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user || !req.tenantId) throw new AppError('Authentication required', 401);
    const complaint = await ComplaintsService.createComplaint({
      ...req.body,
      priority: req.body.priority as ComplaintPriority | undefined,
      tenantId: req.tenantId,
      raisedById: req.user.id,
    });
    res.status(201).json(successResponse('Complaint created', complaint));
  } catch (err) {
    next(err);
  }
};

export const getComplaints = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const result = await ComplaintsService.getComplaints(req.tenantId, {
      status: req.query.status as ComplaintStatus | undefined,
      category: req.query.category as string | undefined,
      page: req.query.page ? Number(req.query.page) : undefined,
      limit: req.query.limit ? Number(req.query.limit) : undefined,
    });

    res.json(
      successResponse('Complaints fetched', result.complaints, {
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

export const updateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user || !req.tenantId) throw new AppError('Authentication required', 401);
    const { complaintId } = req.params;
    if (typeof complaintId !== 'string') {
      throw new AppError('complaintId is required', 400);
    }

    const updated = await ComplaintsService.updateComplaintStatus(
      complaintId,
      req.tenantId,
      {
        status: req.body.status as ComplaintStatus,
        assignedToId: req.body.assignedToId,
        comment: req.body.comment,
      },
      req.user.id
    );
    res.json(successResponse('Complaint updated', updated));
  } catch (err) {
    next(err);
  }
};

export const getComments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const { complaintId } = req.params;
    if (typeof complaintId !== 'string') throw new AppError('complaintId is required', 400);
    const comments = await ComplaintsService.getComplaintComments(complaintId, req.tenantId);
    res.json(successResponse('Comments fetched', comments));
  } catch (err) {
    next(err);
  }
};

export const addComment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user || !req.tenantId) throw new AppError('Authentication required', 401);
    const { complaintId } = req.params;
    if (typeof complaintId !== 'string') throw new AppError('complaintId is required', 400);
    const comment = await ComplaintsService.addComplaintComment(
      complaintId,
      req.tenantId,
      req.user.id,
      req.body.content
    );
    res.status(201).json(successResponse('Comment added', comment));
  } catch (err) {
    next(err);
  }
};

