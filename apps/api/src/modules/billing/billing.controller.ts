import { Role } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import { getEffectiveFeatures } from '../../utils/features';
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

    // Fetch tenant info to get plan synchronously
    const tenant = await prisma.tenant.findUnique({
      where: { id: req.tenantId },
      select: { plan: true, settings: true },
    });

    if (!tenant) throw new AppError('Tenant not found', 404);

    // Check if advancedReports feature is available for this tenant's plan
    const features = getEffectiveFeatures(tenant.plan, tenant.settings as Record<string, unknown>);

    if (!features.advancedReports) {
      throw new AppError('Advanced reports require PRO plan or higher', 402);
    }

    const stats = await BillingService.getRevenueStats(req.tenantId);
    res.json(successResponse('Revenue stats fetched', stats));
  } catch (err) {
    next(err);
  }
};

export const listSubscriptions = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const subscriptions = await BillingService.listTenantSubscriptions();
    res.json(successResponse('Subscriptions fetched', subscriptions));
  } catch (err) {
    next(err);
  }
};

export const updateSubscription = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) throw new AppError('Authentication required', 401);
    const { tenantId } = req.params;
    if (typeof tenantId !== 'string') throw new AppError('tenantId is required', 400);
    const subscription = await BillingService.updateTenantSubscription(
      tenantId,
      req.body,
      req.user.id
    );
    res.json(successResponse('Subscription updated', subscription));
  } catch (err) {
    next(err);
  }
};

// Customer billing portal endpoints
export const createSubscriptionCheckout = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const session = await BillingService.createSubscriptionCheckoutSession(
      req.tenantId,
      req.body.plan,
      req.user.id
    );
    res.json(successResponse('Checkout session created', session));
  } catch (err) {
    next(err);
  }
};

export const verifySubscriptionCheckout = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const result = await BillingService.verifySubscriptionPayment(
      req.body.razorpayOrderId,
      req.body.razorpayPaymentId,
      req.body.signature,
      req.tenantId,
      req.user.id
    );
    res.json(successResponse('Subscription activated', result));
  } catch (err) {
    next(err);
  }
};

// Automatic subscription management endpoints
export const createRazorpaySubscription = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const result = await BillingService.createRazorpaySubscription(
      req.tenantId,
      req.body.plan,
      req.user.id
    );
    res.json(successResponse('Razorpay subscription created', result));
  } catch (err) {
    next(err);
  }
};

export const cancelSubscription = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const result = await BillingService.cancelRazorpaySubscription(
      req.tenantId,
      req.user.id
    );
    res.json(successResponse('Subscription cancelled', result));
  } catch (err) {
    next(err);
  }
};
