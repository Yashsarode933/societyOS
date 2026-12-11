import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as PaymentPlansService from './payment-plans.service';

export const createPaymentPlan = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId || !req.user)
      throw new AppError('Authentication required', 401);

    // Managers can create plans for other users
    const targetUserId = req.body.userId || req.user.id;

    const plan = await PaymentPlansService.createPaymentPlan(
      req.tenantId,
      {
        title: req.body.title,
        description: req.body.description,
        totalAmount: req.body.totalAmount,
        totalInstallments: req.body.totalInstallments,
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : undefined,
      },
      targetUserId
    );
    res.status(201).json(successResponse('Payment plan created', plan));
  } catch (err) {
    next(err);
  }
};

export const getPaymentPlans = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const tenantId = req.tenantId;
    if (!tenantId || !req.user) {
      return next(new AppError('Authentication required', 401));
    }
    const result = await PaymentPlansService.getPaymentPlans(
      tenantId,
      req.user.id,
      {
        status: req.query.status as string | undefined,
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
      }
    );

    res.json(
      successResponse('Payment plans fetched', result.plans, {
        page: result.page || 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
        total: result.total,
        totalPages: result.totalPages,
      })
    );
  } catch (err) {
    next(err);
  }
};

export const approvePaymentPlan = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId || !req.user)
      throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Plan ID is required', 400);
    const plan = await PaymentPlansService.approvePaymentPlan(
      id,
      req.tenantId,
      req.user.id
    );
    res.json(successResponse('Payment plan approved', plan));
  } catch (err) {
    next(err);
  }
};

export const payInstallment = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId || !req.user)
      throw new AppError('Authentication required', 401);
    const { planId } = req.body;
    const plan = await PaymentPlansService.payInstallment(
      planId,
      req.tenantId,
      req.user.id
    );
    res.json(successResponse('Installment paid', plan));
  } catch (err) {
    next(err);
  }
};

export const cancelPaymentPlan = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId || !req.user)
      throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Plan ID is required', 400);
    await PaymentPlansService.cancelPaymentPlan(id, req.tenantId, req.user.id);
    res.json(successResponse('Payment plan cancelled'));
  } catch (err) {
    next(err);
  }
};