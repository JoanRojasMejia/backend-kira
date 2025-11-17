import { ApiProperty } from '@nestjs/swagger';

export class ServiceHealthDto {
  @ApiProperty({
    description: 'Service name',
    example: 'database',
  })
  name: string;

  @ApiProperty({
    description: 'Service status',
    enum: ['healthy', 'degraded', 'down'],
    example: 'healthy',
  })
  status: 'healthy' | 'degraded' | 'down';

  @ApiProperty({
    description: 'Response time in milliseconds',
    example: 15,
    required: false,
  })
  response_time_ms?: number;

  @ApiProperty({
    description: 'Additional details about the service',
    required: false,
  })
  details?: Record<string, any>;

  @ApiProperty({
    description: 'Error message if service is down',
    required: false,
  })
  error?: string;
}

export class SystemMetricsDto {
  @ApiProperty({
    description: 'System uptime in seconds',
    example: 3600,
  })
  uptime_seconds: number;

  @ApiProperty({
    description: 'Memory usage in MB',
  })
  memory: {
    used_mb: number;
    total_mb: number;
    percentage: number;
  };

  @ApiProperty({
    description: 'CPU usage information',
  })
  cpu: {
    cores: number;
    model: string;
  };

  @ApiProperty({
    description: 'Node.js version',
    example: 'v18.17.0',
  })
  node_version: string;

  @ApiProperty({
    description: 'Application version',
    example: '1.0.0',
  })
  app_version: string;
}

export class HealthStatusDto {
  @ApiProperty({
    description: 'Overall system status',
    enum: ['healthy', 'degraded', 'down'],
    example: 'healthy',
  })
  status: 'healthy' | 'degraded' | 'down';

  @ApiProperty({
    description: 'Timestamp of health check',
    example: '2024-01-16T10:30:00Z',
  })
  timestamp: Date;

  @ApiProperty({
    description: 'Individual service health statuses',
    type: [ServiceHealthDto],
  })
  services: ServiceHealthDto[];

  @ApiProperty({
    description: 'System metrics',
    type: SystemMetricsDto,
  })
  metrics: SystemMetricsDto;
}
