import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthService } from './health.service';
import { HealthStatusDto } from './dto/health-status.dto';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({
    summary: 'Get comprehensive health status',
    description:
      'Returns detailed health information about all system components including database, memory, and application status',
  })
  @ApiResponse({
    status: 200,
    description: 'Health status retrieved successfully',
    type: HealthStatusDto,
  })
  async getHealth(): Promise<HealthStatusDto> {
    return await this.healthService.getHealthStatus();
  }

  @Get('live')
  @ApiOperation({
    summary: 'Liveness probe',
    description:
      'Simple liveness check for Kubernetes/Docker. Returns 200 if application is running.',
  })
  @ApiResponse({
    status: 200,
    description: 'Application is alive',
  })
  async checkLiveness(): Promise<{ status: string }> {
    return await this.healthService.isAlive();
  }

  @Get('ready')
  @ApiOperation({
    summary: 'Readiness probe',
    description:
      'Readiness check for Kubernetes/Docker. Returns 200 if application is ready to serve traffic (database connected, etc.)',
  })
  @ApiResponse({
    status: 200,
    description: 'Application is ready',
  })
  @ApiResponse({
    status: 503,
    description: 'Application is not ready',
  })
  async checkReadiness(): Promise<{ status: string; ready: boolean }> {
    return await this.healthService.isReady();
  }
}
