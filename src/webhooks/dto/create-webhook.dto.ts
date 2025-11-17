import { IsString, IsNotEmpty, IsEnum, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { WebhookEventType } from '../../common/enums';

export class CreateWebhookDto {
  @ApiProperty({
    description: 'Payment link ID associated with this webhook',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsNotEmpty()
  payment_link_id: string;

  @ApiProperty({
    description: 'Type of webhook event',
    enum: WebhookEventType,
    example: WebhookEventType.PAYMENT_COMPLETED,
  })
  @IsEnum(WebhookEventType)
  event_type: WebhookEventType;

  @ApiProperty({
    description: 'Webhook payload data',
    example: {
      transaction_id: 'abc123',
      amount: 1000,
      status: 'completed',
    },
  })
  @IsObject()
  payload: Record<string, any>;
}
