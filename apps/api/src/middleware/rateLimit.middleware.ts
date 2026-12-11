import { Request } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { RedisReply, RedisStore } from 'rate-limit-redis';
import redis from '../config/redis';
import { errorResponse } from '../utils/apiResponse';

const passthrough = (_req: unknown, _res: unknown, next: () => void) => next();
const shouldBypassRateLimit =
  process.env.NODE_ENV === 'test' ||
  process.env.DISABLE_RATE_LIMITS === 'true' ||
  process.env.NODE_ENV === 'development' ||
  !process.env.REDIS_URL;

const createRedisStore = (prefix: string) => {
  try {
    return new RedisStore({
      prefix,
      sendCommand: (command: string, ...args: string[]) =>
        redis.call(command, args) as Promise<RedisReply>,
    });
  } catch {
    return null;
  }
};

// Use memory store if Redis unavailable
export const globalRateLimit = shouldBypassRateLimit
  ? passthrough
  : rateLimit({
      store: createRedisStore('rl:global:') || undefined,
      windowMs: 15 * 60 * 1000,
      max: 100,
      message: errorResponse('Too many requests, please try again later'),
      standardHeaders: true,
      legacyHeaders: false,
    });

export const authRateLimit = shouldBypassRateLimit
  ? passthrough
  : rateLimit({
      store: createRedisStore('rl:auth:') || undefined,
      windowMs: 15 * 60 * 1000,
      max: 10,
      message: errorResponse('Too many auth attempts, please try again in 15 minutes'),
      standardHeaders: true,
      legacyHeaders: false,
    });

export const apiRateLimit = shouldBypassRateLimit
  ? passthrough
  : rateLimit({
      store: createRedisStore('rl:api:') || undefined,
      windowMs: 60 * 1000,
      max: 60,
      message: errorResponse('Rate limit exceeded'),
      standardHeaders: true,
      legacyHeaders: false,
    });

export const exportRateLimit = shouldBypassRateLimit
  ? passthrough
  : rateLimit({
      store: createRedisStore('rl:export:') || undefined,
      windowMs: 60 * 60 * 1000, // 1 hour window
      max: 5, // max 5 exports per hour per user/ip
      keyGenerator: (req: Request) => {
        // prefer authenticated user id; if not present, prefix the IP so express-rate-limit won't treat it as a raw IPv6/IPv4 address
        if (req.user?.id) return `user:${req.user.id}`;
        const forwarded = req?.headers?.['x-forwarded-for'];
        const forwardedIp = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0];
        const socketIp = req.socket?.remoteAddress || req.ip || '';
        return `ip:${ipKeyGenerator((forwardedIp || socketIp).trim())}`;
      },
      message: errorResponse('Too many export requests, please try again later'),
      standardHeaders: true,
      legacyHeaders: false,
    });
