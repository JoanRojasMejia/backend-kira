import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentLink } from '../entities/payment-link.entity';
import {
  HealthStatusDto,
  ServiceHealthDto,
  SystemMetricsDto,
} from './dto/health-status.dto';
import * as os from 'os';

/**
 * Health Check Service
 * Monitors system health and provides comprehensive status reporting
 */
@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);
  private readonly startTime: number;

  constructor(
    @InjectRepository(PaymentLink)
    private readonly paymentLinkRepository: Repository<PaymentLink>,
  ) {
    this.startTime = Date.now();
  }

  /**
   * Get comprehensive health status
   */
  async getHealthStatus(): Promise<HealthStatusDto> {
    this.logger.log('Running health check');

    const services = await this.checkAllServices();
    const metrics = this.getSystemMetrics();

    // Determine overall status based on services
    const overallStatus = this.calculateOverallStatus(services);

    return {
      status: overallStatus,
      timestamp: new Date(),
      services,
      metrics,
    };
  }

  /**
   * Check all services health
   */
  private async checkAllServices(): Promise<ServiceHealthDto[]> {
    const services: ServiceHealthDto[] = [];

    // Check database
    services.push(await this.checkDatabase());

    // Check application
    services.push(this.checkApplication());

    // Check memory
    services.push(this.checkMemory());

    return services;
  }

  /**
   * Check database connectivity and performance
   */
  private async checkDatabase(): Promise<ServiceHealthDto> {
    const startTime = Date.now();

    try {
      // Simple query to check database connectivity
      await this.paymentLinkRepository.query('SELECT 1');

      const responseTime = Date.now() - startTime;

      return {
        name: 'database',
        status: responseTime < 100 ? 'healthy' : 'degraded',
        response_time_ms: responseTime,
        details: {
          type: 'PostgreSQL',
          connected: true,
        },
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      this.logger.error(`Database health check failed: ${errorMessage}`);

      return {
        name: 'database',
        status: 'down',
        response_time_ms: Date.now() - startTime,
        error: errorMessage,
        details: {
          type: 'PostgreSQL',
          connected: false,
        },
      };
    }
  }

  /**
   * Check application health
   */
  private checkApplication(): ServiceHealthDto {
    return {
      name: 'application',
      status: 'healthy',
      details: {
        name: 'Kira Payments Backend',
        environment: process.env.NODE_ENV || 'development',
        uptime_seconds: this.getUptimeSeconds(),
      },
    };
  }

  /**
   * Check memory usage
   */
  private checkMemory(): ServiceHealthDto {
    const memoryUsage = process.memoryUsage();
    const usedMB = Math.round(memoryUsage.heapUsed / 1024 / 1024);
    const totalMB = Math.round(memoryUsage.heapTotal / 1024 / 1024);
    const percentage = Math.round((usedMB / totalMB) * 100);

    // Consider memory degraded if over 80% usage
    const status = percentage > 80 ? 'degraded' : 'healthy';

    return {
      name: 'memory',
      status,
      details: {
        used_mb: usedMB,
        total_mb: totalMB,
        percentage,
        rss_mb: Math.round(memoryUsage.rss / 1024 / 1024),
      },
    };
  }

  /**
   * Get system metrics
   */
  private getSystemMetrics(): SystemMetricsDto {
    const memoryUsage = process.memoryUsage();
    const totalMemoryMB = Math.round(os.totalmem() / 1024 / 1024);
    const freeMemoryMB = Math.round(os.freemem() / 1024 / 1024);
    const usedMemoryMB = totalMemoryMB - freeMemoryMB;

    const cpus = os.cpus();

    return {
      uptime_seconds: this.getUptimeSeconds(),
      memory: {
        used_mb: usedMemoryMB,
        total_mb: totalMemoryMB,
        percentage: Math.round((usedMemoryMB / totalMemoryMB) * 100),
      },
      cpu: {
        cores: cpus.length,
        model: cpus[0]?.model || 'Unknown',
      },
      node_version: process.version,
      app_version: process.env.npm_package_version || '1.0.0',
    };
  }

  /**
   * Calculate overall system status based on individual services
   */
  private calculateOverallStatus(
    services: ServiceHealthDto[],
  ): 'healthy' | 'degraded' | 'down' {
    const hasDown = services.some((service) => service.status === 'down');
    const hasDegraded = services.some(
      (service) => service.status === 'degraded',
    );

    if (hasDown) {
      return 'down';
    } else if (hasDegraded) {
      return 'degraded';
    } else {
      return 'healthy';
    }
  }

  /**
   * Get application uptime in seconds
   */
  private getUptimeSeconds(): number {
    return Math.floor((Date.now() - this.startTime) / 1000);
  }

  /**
   * Simple liveness check (returns 200 if app is running)
   */
  async isAlive(): Promise<{ status: string }> {
    return { status: 'ok' };
  }

  /**
   * Readiness check (returns 200 if app is ready to serve traffic)
   */
  async isReady(): Promise<{ status: string; ready: boolean }> {
    try {
      // Check if database is accessible
      await this.paymentLinkRepository.query('SELECT 1');
      return { status: 'ok', ready: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Readiness check failed: ${errorMessage}`);
      throw new Error('Service not ready');
    }
  }
}
