import { NextFunction, Request, Response } from 'express';
import { AppError } from './errorHandler';
import { isFeatureAvailable } from '../utils/features';

interface FeatureOptions {
  feature: string;
  requireRole?: boolean;
}

// Middleware to check feature access based on tenant plan
export const requireFeature = (feature: string) => {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      // For authenticated routes, req.tenantId and user should be available
      // For public routes, we need to fetch tenant info differently

      // This middleware should be used after authenticate middleware
      if (!req.tenantId) {
        throw new AppError('Tenant context required', 400);
      }

      // Get tenant plan from request (populated by auth middleware)
      const tenantPlan = (req as Request & { tenantPlan?: string }).tenantPlan;

      // If we don't have plan info, try to fetch it (for public endpoints)
      if (!tenantPlan) {
        // For now, skip feature check if no plan available
        // In production, you'd fetch tenant by slug
        next();
        return;
      }

      if (!isFeatureAvailable(feature as never, tenantPlan)) {
        throw new AppError(
          `This feature requires a higher subscription plan. Upgrade to use ${feature}.`,
          402 // Payment Required
        );
      }

      next();
    } catch (err) {
      next(err);
    }
  };
};
