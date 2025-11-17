import { IsString, IsNotEmpty, IsUrl } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SimulateWebhookDto {
  @ApiProperty({
    description: 'Webhook event ID to simulate delivery',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsNotEmpty()
  webhook_id: string;

  @ApiProperty({
    description: 'Target URL to send the webhook to',
    example: 'https://webhook.site/unique-url',
  })
  @IsUrl()
  @IsNotEmpty()
  target_url: string;
}
