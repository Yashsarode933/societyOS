import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import logger from '../config/logger';
import { errorResponse } from '../utils/apiResponse';
import Sentry, { captureErrorWithAlert } from '../config/sentry';

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
) => {
  const asError = err as { message?: string; stack?: string; statusCode?: number };

  // Log error locally
  logger.error({
    message: asError?.message,
    stack: asError?.stack,
    url: req.url,
    method: req.method,
    tenantId: req.tenantId,
    userId: req.user?.id,
    statusCode: asError?.statusCode,
  });

  // For unhandled 500 errors or critical errors, report to Sentry with alert context
  if (process.env.SENTRY_DSN && (!asError?.statusCode || asError.statusCode >= 500)) {
    captureErrorWithAlert(err as Error, {
      url: req.url,
      method: req.method,
      tenantId: req.tenantId,
      userId: req.user?.id,
      userAgent: req.get('User-Agent'),
      ip: req.ip,
    });
  }

  if (err instanceof ZodError) {
    return res
      .status(400)
      .json(
        errorResponse(
          'Validation failed',
          err.issues
            .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
            .join(', ')
        )
      );
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json(errorResponse(err.message));
  }

  return res.status(500).json(errorResponse('Internal server error'));
};
