import { Role } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as BillingService from './billing.service';

export const generateMonthlyDues = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Tenant context is required', 400);
    const result = await BillingService.generateMonthlyDues(
      req.tenantId,
      req.body.month,
      req.body.year,
      req.body.amount,
      req.user.id
    );
    res.status(201).json(successResponse('Monthly dues generated', result));
  } catch (err) {
    next(err);
  }
};

export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const order = await BillingService.createRazorpayOrder(
      req.body.paymentId,
      req.tenantId,
      req.user.id
    );
    res.json(successResponse('Razorpay order created', order));
  } catch (err) {
    next(err);
  }
};

export const verifyPayment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const payment = await BillingService.verifyPayment(
      req.body.razorpayOrderId,
      req.body.razorpayPaymentId,
      req.body.signature,
      req.tenantId,
      req.user.id
    );
    res.json(successResponse('Payment verified', payment));
  } catch (err) {
    next(err);
  }
};

export const getHistory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const history = await BillingService.getPaymentHistory(
      req.tenantId,
      req.user.id,
      req.user.role
    );
    res.json(successResponse('Payment history fetched', history));
  } catch (err) {
    next(err);
  }
};

export const getRevenueStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    if (
      req.user.role !== Role.MANAGER &&
      req.user.role !== Role.ADMIN &&
      req.user.role !== Role.SUPER_ADMIN
    ) {
      throw new AppError('Insufficient permissions', 403);
    }
    const stats = await BillingService.getRevenueStats(req.tenantId);
    res.json(successResponse('Revenue stats fetched', stats));
  } catch (err) {
    next(err);
  }
};

