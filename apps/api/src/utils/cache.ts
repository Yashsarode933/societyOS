import redis from '../config/redis';
import logger from '../config/logger';

const DEFAULT_TTL = 300; // 5 minutes

// In-memory LRU cache for frequently accessed small values
const memoryCache = new Map<string, { value: unknown; expires: number }>();
const MAX_MEMORY_CACHE_SIZE = 1000;

// Clean expired entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of memoryCache.entries()) {
    if (entry.expires < now) {
      memoryCache.delete(key);
    }
  }
}, 60000); // Run every minute

export const cacheService = {
  /**
   * Get cached value - check memory cache first, then Redis
   */
  async get<T>(key: string): Promise<T | null> {
    // Check memory cache first
    const memoryEntry = memoryCache.get(key);
    if (memoryEntry && memoryEntry.expires > Date.now()) {
      return memoryEntry.value as T;
    }
    if (memoryEntry) {
      memoryCache.delete(key);
    }

    // Fallback to Redis
    try {
      const value = await redis.get(key);
      if (value) {
        const parsed = JSON.parse(value);
        // Cache small values in memory too
        if (typeof value === 'string' && value.length < 10000) {
          if (memoryCache.size >= MAX_MEMORY_CACHE_SIZE) {
            const firstKey = memoryCache.keys().next().value;
            if (firstKey) memoryCache.delete(firstKey);
          }
          memoryCache.set(key, { value: parsed, expires: Date.now() + DEFAULT_TTL * 1000 });
        }
        return parsed;
      }
      return null;
    } catch (error) {
      logger.warn('Cache get failed:', error);
      return null;
    }
  },

  /**
   * Set cached value with TTL - also store in memory cache
   */
  async set(key: string, value: unknown, ttl: number = DEFAULT_TTL): Promise<void> {
    // Update memory cache
    if (memoryCache.size >= MAX_MEMORY_CACHE_SIZE) {
      const firstKey = memoryCache.keys().next().value;
      if (firstKey) memoryCache.delete(firstKey);
    }
    memoryCache.set(key, { value, expires: Date.now() + ttl * 1000 });

    // Also store in Redis
    try {
      await redis.set(key, JSON.stringify(value), 'EX', ttl);
    } catch (error) {
      logger.warn('Cache set failed:', error);
    }
  },

  /**
   * Invalidate cache key - memory and Redis
   */
  async del(key: string): Promise<void> {
    memoryCache.delete(key);
    try {
      await redis.del(key);
    } catch (error) {
      logger.warn('Cache delete failed:', error);
    }
  },

  /**
   * Invalidate multiple keys matching pattern
   */
  async delPattern(pattern: string): Promise<void> {
    // Delete from memory cache
    for (const key of memoryCache.keys()) {
      if (pattern === '*' || key.includes(pattern)) {
        memoryCache.delete(key);
      }
    }

    try {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      logger.warn('Cache pattern delete failed:', error);
    }
  },

  /**
   * Check if key exists
   */
  async exists(key: string): Promise<boolean> {
    // Check memory cache first
    const memoryEntry = memoryCache.get(key);
    if (memoryEntry && memoryEntry.expires > Date.now()) {
      return true;
    }
    if (memoryEntry) {
      memoryCache.delete(key);
    }

    try {
      const result = await redis.exists(key);
      return result === 1;
    } catch {
      return false;
    }
  },
};

// Cache key generators
export const cacheKeys = {
  tenantStats: (tenantId: string) => `tenant:stats:${tenantId}`,
  tenantAnnouncements: (tenantId: string) => `tenant:announcements:${tenantId}`,
  userNotifications: (userId: string) => `user:notifications:${userId}`,
  complaintStats: (tenantId: string) => `tenant:complaint-stats:${tenantId}`,
  amenityAvailability: (amenityId: string, date: string) => `amenity:availability:${amenityId}:${date}`,
};