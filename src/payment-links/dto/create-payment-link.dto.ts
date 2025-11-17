import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsOptional,
  IsUrl,
  IsDateString,
  Length,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePaymentLinkDto {
  @ApiProperty({
    description: 'Unique identifier for the merchant',
    example: 'merchant_123',
  })
  @IsNotEmpty()
  @IsString()
  merchant_id: string;

  @ApiProperty({
    description: 'Payment amount in USD',
    example: 100.5,
    minimum: 0.01,
  })
  @IsNotEmpty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount_usd: number;

  @ApiProperty({
    description: 'Source currency code (ISO 4217)',
    example: 'USD',
    minLength: 3,
    maxLength: 3,
  })
  @IsNotEmpty()
  @IsString()
  @Length(3, 3)
  currency_from: string;

  @ApiProperty({
    description: 'Target currency code (ISO 4217)',
    example: 'MXN',
    minLength: 3,
    maxLength: 3,
  })
  @IsNotEmpty()
  @IsString()
  @Length(3, 3)
  currency_to: string;

  @ApiPropertyOptional({
    description: 'Payment link expiration date and time (ISO 8601)',
    example: '2024-12-31T23:59:59Z',
  })
  @IsOptional()
  @IsDateString()
  expires_at?: string;

  @ApiPropertyOptional({
    description: 'Human-readable description of the payment',
    example: 'Payment for order #12345',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'Webhook URL for payment notifications',
    example: 'https://merchant.com/webhooks/payment',
  })
  @IsOptional()
  @IsUrl()
  webhook_url?: string;
}
