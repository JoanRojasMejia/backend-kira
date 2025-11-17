import { ApiProperty } from '@nestjs/swagger';

export class PspPaymentRequestDto {
  @ApiProperty({
    description: 'Amount to charge',
    example: 1000.5,
  })
  amount: number;

  @ApiProperty({
    description: 'Currency code',
    example: 'USD',
  })
  currency: string;

  @ApiProperty({
    description: 'Payment method token or ID',
    example: 'pm_1234567890abcdef',
  })
  payment_method: string;

  @ApiProperty({
    description: 'Payment description',
    example: 'Payment for order #123',
    required: false,
  })
  description?: string;

  @ApiProperty({
    description: 'Merchant reference ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  merchant_reference: string;
}

export class PspPaymentResponseDto {
  @ApiProperty({
    description: 'PSP transaction ID',
    example: 'pi_3MtwBwLkdIwHu7ix28a3tqPa',
  })
  transaction_id: string;

  @ApiProperty({
    description: 'Payment status',
    example: 'succeeded',
    enum: ['succeeded', 'failed', 'pending', 'processing'],
  })
  status: string;

  @ApiProperty({
    description: 'Amount charged',
    example: 1000.5,
  })
  amount: number;

  @ApiProperty({
    description: 'Currency',
    example: 'USD',
  })
  currency: string;

  @ApiProperty({
    description: 'PSP provider name',
    example: 'stripe',
  })
  provider: string;

  @ApiProperty({
    description: 'Processing time in milliseconds',
    example: 245,
  })
  processing_time_ms: number;

  @ApiProperty({
    description: 'Error message if failed',
    required: false,
  })
  error_message?: string;

  @ApiProperty({
    description: 'Error code if failed',
    required: false,
  })
  error_code?: string;

  @ApiProperty({
    description: 'Timestamp of the transaction',
    example: '2024-01-16T10:30:00Z',
  })
  timestamp: Date;
}
