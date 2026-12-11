import Redis from 'ioredis';
import logger from './logger';

// Disable auto-reconnect to prevent infinite retry loops when Redis is not available
const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  retryStrategy: () => null, // Disable retry - don't keep trying to reconnect
  enableOfflineQueue: false,
  maxRetriesPerRequest: 1,
  connectTimeout: 2000,
});

redis.on('connect', () => logger.info('Redis connected'));
redis.on('error', (err) => {
  // Log but don't crash - Redis is optional for basic functionality
  logger.warn('Redis unavailable (some features may not work):', err.message);
});

export default redis;
