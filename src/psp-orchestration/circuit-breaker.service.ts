import { Injectable, Logger, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { type Cache } from 'cache-manager';
import { PspHealth } from '../entities/psp-health.entity';
import { PspStatus } from '../common/enums';
import { CACHE_TTL } from '../config/redis.config';

/**
 * Circuit Breaker Service
 * Manages PSP health state and implements circuit breaker pattern
 * to prevent cascading failures
 * Uses Redis cache to reduce database queries for PSP health checks
 */
@Injectable()
export class CircuitBreakerService {
  private readonly logger = new Logger(CircuitBreakerService.name);

  constructor(
    @InjectRepository(PspHealth)
    private readonly pspHealthRepository: Repository<PspHealth>,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  // Circuit breaker thresholds
  private readonly FAILURE_THRESHOLD = 3; // Failures before marking as DEGRADED
  private readonly DOWN_THRESHOLD = 5; // Failures before marking as DOWN
  private readonly RECOVERY_TIME_MS = 60000; // 1 minute cooldown before retry
  private readonly DEGRADED_RECOVERY_TIME_MS = 30000; // 30 seconds for degraded

  /**
   * Check if a PSP is available for processing payments
   */
  async isPspAvailable(psp: string): Promise<boolean> {
    const health = await this.getPspHealth(psp);

    // If PSP is healthy, it's available
    if (health.status === PspStatus.HEALTHY) {
      return true;
    }

    // If PSP is degraded, check if enough time has passed for retry
    if (health.status === PspStatus.DEGRADED) {
      if (!health.last_failure_at) return true;

      const timeSinceFailure =
        Date.now() - new Date(health.last_failure_at).getTime();
      const canRetry = timeSinceFailure >= this.DEGRADED_RECOVERY_TIME_MS;

      if (canRetry) {
        this.logger.log(
          `PSP ${psp} is DEGRADED but cooldown period passed, allowing retry`,
        );
      }

      return canRetry;
    }

    // If PSP is down, check if enough time has passed for recovery attempt
    if (health.status === PspStatus.DOWN) {
      if (!health.last_failure_at) return false;

      const timeSinceFailure =
        Date.now() - new Date(health.last_failure_at).getTime();
      const canRetry = timeSinceFailure >= this.RECOVERY_TIME_MS;

      if (canRetry) {
        this.logger.log(
          `PSP ${psp} is DOWN but cooldown period passed, allowing recovery attempt`,
        );
      }

      return canRetry;
    }

    return false;
  }

  /**
   * Get all available PSPs sorted by health and fail count
   */
  async getAvailablePsps(): Promise<string[]> {
    const allPsps = await this.pspHealthRepository.find({
      order: {
        status: 'ASC', // HEALTHY first
        fail_count: 'ASC', // Lower fail count first
      },
    });

    const availablePsps: string[] = [];

    for (const psp of allPsps) {
      const isAvailable = await this.isPspAvailable(psp.psp);
      if (isAvailable) {
        availablePsps.push(psp.psp);
      }
    }

    return availablePsps;
  }

  /**
   * Record a successful payment with a PSP
   * Resets failure count and marks as healthy
   * Invalidates cache to ensure fresh data
   */
  async recordSuccess(psp: string): Promise<void> {
    const health = await this.getPspHealth(psp);

    health.status = PspStatus.HEALTHY;
    health.fail_count = 0;
    health.last_failure_at = null;

    await this.pspHealthRepository.save(health);

    // Invalidate cache so next read gets fresh data
    await this.invalidatePspHealthCache(psp);

    this.logger.log(`PSP ${psp} marked as HEALTHY after successful payment`);
  }

  /**
   * Record a failed payment with a PSP
   * Increments failure count and updates status based on thresholds
   * Invalidates cache to ensure fresh data
   */
  async recordFailure(psp: string, error?: string): Promise<void> {
    const health = await this.getPspHealth(psp);

    health.fail_count += 1;
    health.last_failure_at = new Date();

    // Determine new status based on failure count
    if (health.fail_count >= this.DOWN_THRESHOLD) {
      health.status = PspStatus.DOWN;
      this.logger.error(
        `PSP ${psp} marked as DOWN (${health.fail_count} failures). Error: ${error || 'Unknown'}`,
      );
    } else if (health.fail_count >= this.FAILURE_THRESHOLD) {
      health.status = PspStatus.DEGRADED;
      this.logger.warn(
        `PSP ${psp} marked as DEGRADED (${health.fail_count} failures). Error: ${error || 'Unknown'}`,
      );
    } else {
      this.logger.warn(
        `PSP ${psp} failure recorded (${health.fail_count} failures). Error: ${error || 'Unknown'}`,
      );
    }

    await this.pspHealthRepository.save(health);

    // Invalidate cache so next read gets fresh data
    await this.invalidatePspHealthCache(psp);
  }

  /**
   * Get PSP health record, creating if it doesn't exist
   * Uses Redis cache to reduce database queries (10 second TTL)
   */
  private async getPspHealth(psp: string): Promise<PspHealth> {
    const cacheKey = `psp_health:${psp}`;

    // Try to get from cache
    const cachedHealth = await this.cacheManager.get<PspHealth>(cacheKey);
    if (cachedHealth) {
      this.logger.debug(`Cache HIT: ${cacheKey} (from Redis)`);
      return cachedHealth;
    }

    this.logger.debug(`Cache MISS: ${cacheKey} - fetching from DB`);

    // Get from database
    let health = await this.pspHealthRepository.findOne({ where: { psp } });

    if (!health) {
      // Create new health record for unknown PSP
      health = this.pspHealthRepository.create({
        psp,
        status: PspStatus.HEALTHY,
        fail_count: 0,
        last_failure_at: null,
      });
      await this.pspHealthRepository.save(health);
      this.logger.log(`Created new health record for PSP: ${psp}`);
    }

    // Cache for 10 seconds
    await this.cacheManager.set(
      cacheKey,
      health,
      CACHE_TTL.CIRCUIT_BREAKER * 1000,
    );

    return health;
  }

  /**
   * Invalidate cache for a PSP health record
   */
  private async invalidatePspHealthCache(psp: string): Promise<void> {
    const cacheKey = `psp_health:${psp}`;
    await this.cacheManager.del(cacheKey);
    this.logger.debug(`Cache invalidated: ${cacheKey}`);
  }

  /**
   * Get health status for all PSPs
   */
  async getAllPspHealth(): Promise<PspHealth[]> {
    return await this.pspHealthRepository.find({
      order: {
        status: 'ASC',
        fail_count: 'ASC',
      },
    });
  }

  /**
   * Manually reset a PSP to healthy state (admin operation)
   * Invalidates cache to ensure fresh data
   */
  async resetPspHealth(psp: string): Promise<PspHealth> {
    const health = await this.getPspHealth(psp);

    health.status = PspStatus.HEALTHY;
    health.fail_count = 0;
    health.last_failure_at = null;

    await this.pspHealthRepository.save(health);

    // Invalidate cache so next read gets fresh data
    await this.invalidatePspHealthCache(psp);

    this.logger.log(`PSP ${psp} health manually reset to HEALTHY`);

    return health;
  }
}
