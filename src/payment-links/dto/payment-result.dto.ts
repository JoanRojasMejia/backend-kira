import { ApiProperty } from '@nestjs/swagger';
import { TransactionStatus } from '../../common/enums';

export class PaymentResultDto {
  @ApiProperty({
    description: 'Payment processing status',
    example: 'success',
    enum: ['success', 'failed'],
  })
  status: 'success' | 'failed';

  @ApiProperty({
    description: 'Transaction ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  transaction_id: string;

  @ApiProperty({
    description: 'Original amount without fees',
    example: 100.0,
  })
  original_amount: number;

  @ApiProperty({
    description: 'Total fees applied',
    example: 5.5,
  })
  fees: number;

  @ApiProperty({
    description: 'Total amount including fees',
    example: 105.5,
  })
  total_amount: number;

  @ApiProperty({
    description: 'PSP used for processing',
    example: 'stripe',
  })
  psp_used: string;

  @ApiProperty({
    description: 'Transaction status from database',
    example: TransactionStatus.COMPLETED,
    enum: TransactionStatus,
  })
  transaction_status: TransactionStatus;

  @ApiProperty({
    description: 'PSP reference number',
    example: 'stripe_1731840000_abc123',
    required: false,
  })
  psp_reference?: string;

  @ApiProperty({
    description: 'Error message if payment failed',
    example: 'All payment providers failed',
    required: false,
  })
  error_message?: string;

  @ApiProperty({
    description: 'Processing time in milliseconds',
    example: 250,
  })
  processing_time_ms: number;
}