import rateLimit from 'express-rate-limit';
import { errorResponse } from '../utils/apiResponse';

const passthrough = (_req: unknown, _res: unknown, next: () => void) => next();
const isTestEnv = process.env.NODE_ENV === 'test';

export const globalRateLimit = isTestEnv
  ? passthrough
  : rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 100,
      message: errorResponse('Too many requests, please try again later'),
      standardHeaders: true,
      legacyHeaders: false,
    });

export const authRateLimit = isTestEnv
  ? passthrough
  : rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 10,
      message: errorResponse('Too many auth attempts, please try again in 15 minutes'),
      standardHeaders: true,
      legacyHeaders: false,
    });

export const apiRateLimit = isTestEnv
  ? passthrough
  : rateLimit({
      windowMs: 60 * 1000,
      max: 60,
      message: errorResponse('Rate limit exceeded'),
      standardHeaders: true,
      legacyHeaders: false,
    });
