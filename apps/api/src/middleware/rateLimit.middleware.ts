import { Request } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { RedisReply, RedisStore } from 'rate-limit-redis';
import Redis from 'ioredis';
import logger from '../config/logger';
import { errorResponse } from '../utils/apiResponse';

// Dedicated connection for the rate limiter. It must queue commands while
// connecting (enableOfflineQueue: true) — the shared health-check client in
// config/redis has enableOfflineQueue: false, so RedisStore construction at
// import time threw "Stream isn't writeable" before the socket was ready.
// Queueing keeps limits enforced once Redis is up and never weakens them.
const rateLimitRedis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
  enableOfflineQueue: true,
  // commandTimeout: queued commands reject after 5s instead of hanging forever
  // when Redis is unreachable.
  commandTimeout: 5000,
  // Cap reconnect attempts so a wrong REDIS_URL surfaces as errors, not an
  // unbounded offline queue.
  retryStrategy: (times) => (times > 20 ? null : Math.min(times * 500, 5000)),
});
rateLimitRedis.on('connect', () => logger.info('Rate-limit Redis connected'));
rateLimitRedis.on('error', (err) => logger.warn('Rate-limit Redis unavailable:', (err as Error).message));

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
        rateLimitRedis.call(command, args) as Promise<RedisReply>,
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
