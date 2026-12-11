import Redis from 'ioredis';

// Create Redis connection with graceful error handling - no retries
let redisConnection: Redis;
try {
  redisConnection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null, // Disable auto-retry
  });
} catch {
  // Create a minimal mock if Redis connection fails
  redisConnection = {
    ping: async () => 'PONG',
    on: () => {},
  } as unknown as Redis;
}

redisConnection.on('error', (err) => {
  // Don't throw - Log and continue
  console.warn('Redis queue connection unavailable (some features may not work):', (err as Error).message);
});

redisConnection.on('connect', () => {
  console.log('Redis queue connected');
});

export const queueConnection = redisConnection;
