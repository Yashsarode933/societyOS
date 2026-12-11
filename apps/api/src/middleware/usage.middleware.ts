import { NextFunction, Request, Response } from 'express';
import { logApiUsage } from '../modules/analytics/usage.service';

export const usageTrackingMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  const start = Date.now();
  const originalSend = _res.send.bind(_res);

  _res.send = function (body?: any) {
    const responseTime = Date.now() - start;
    const statusCode = _res.statusCode;

    // Only track for authenticated requests with tenant context
    const tenantId = req.tenantId;
    const endpoint = req.path;
    const method = req.method;

    if (tenantId) {
      logApiUsage({
        tenantId,
        endpoint,
        method,
        responseTime,
        statusCode,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      }).catch(() => {}); // Don't block response on logging failure
    }

    return originalSend(body);
  };

  next();
};
