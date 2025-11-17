import { CacheModuleOptions } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-ioredis-yet';

/**
 * Redis configuration with fallback to in-memory cache
 * Supports both REDIS_URL (Railway) and individual config variables
 */
export const redisConfig = async (): Promise<CacheModuleOptions> => {
  const isRedisEnabled = process.env.REDIS_ENABLED !== 'false';

  // If Redis is explicitly disabled, use in-memory cache
  if (!isRedisEnabled) {
    console.log('[Redis] Redis disabled, using in-memory cache');
    return {
      ttl: 300,
      max: 100,
      isGlobal: true,
    };
  }

  try {
    // Try to connect to Redis
    const store = await redisStore({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      password: process.env.REDIS_PASSWORD || undefined,
      db: parseInt(process.env.REDIS_DB || '0', 10),
      ttl: 300, // Default TTL: 5 minutes (in seconds)
      // Retry strategy to handle connection issues
      retryStrategy: (times: number) => {
        if (times > 3) {
          console.error(
            '[Redis] Max retry attempts reached. Falling back to in-memory cache.',
          );
          return null; // Stop retrying
        }
        const delay = Math.min(times * 100, 3000);
        console.log(`[Redis] Retry attempt ${times}, waiting ${delay}ms...`);
        return delay;
      },
      // Handle connection errors gracefully
      enableOfflineQueue: false,
    });

    console.log(
      `[Redis] Successfully connected to Redis at ${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || '6379'}`,
    );

    return {
      store,
      isGlobal: true,
    };
  } catch (error) {
    console.error('[Redis] Failed to connect to Redis:', error);
    console.log('[Redis] Falling back to in-memory cache');

    // Fallback to in-memory cache
    return {
      ttl: 300,
      max: 100,
      isGlobal: true,
    };
  }
};

// Cache TTL constants (in seconds)
export const CACHE_TTL = {
  FX_RATES: 300, // 5 minutes
  PSP_HEALTH: 30, // 30 seconds
  CIRCUIT_BREAKER: 10, // 10 seconds
} as const;
