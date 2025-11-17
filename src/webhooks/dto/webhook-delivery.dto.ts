import { ApiProperty } from '@nestjs/swagger';
import { WebhookStatus } from '../../common/enums';

export class WebhookDeliveryDto {
  @ApiProperty({
    description: 'Webhook event ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  webhook_id: string;

  @ApiProperty({
    description: 'Delivery status',
    enum: WebhookStatus,
    example: WebhookStatus.SENT,
  })
  status: WebhookStatus;

  @ApiProperty({
    description: 'Target URL where webhook was sent',
    example: 'https://merchant.example.com/webhooks',
  })
  target_url: string;

  @ApiProperty({
    description: 'HTTP status code received from target',
    example: 200,
    required: false,
  })
  http_status?: number;

  @ApiProperty({
    description: 'Response body from target',
    required: false,
  })
  response_body?: string;

  @ApiProperty({
    description: 'Number of delivery attempts',
    example: 1,
  })
  attempts: number;

  @ApiProperty({
    description: 'Time taken to deliver in milliseconds',
    example: 245,
  })
  delivery_time_ms: number;

  @ApiProperty({
    description: 'Error message if delivery failed',
    required: false,
  })
  error_message?: string;

  @ApiProperty({
    description: 'Next retry time if failed',
    required: false,
  })
  next_retry_at?: Date;
}
