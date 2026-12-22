import Redis from 'ioredis';
import logger from './logger';

// Dedicated BullMQ connection. Workers/queues need maxRetriesPerRequest: null
// so commands survive reconnects; the shared health-check client (config/redis)
// cannot be reused for them.
const redisConnection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
  enableOfflineQueue: true,
});

redisConnection.on('connect', () => logger.info('BullMQ Redis connected'));
redisConnection.on('error', (err) => {
  // Don't crash - BullMQ jobs resume when Redis is back
  logger.warn('BullMQ Redis unavailable (jobs will wait):', (err as Error).message);
});

export const queueConnection = redisConnection;
