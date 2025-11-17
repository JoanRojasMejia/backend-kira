import { ApiProperty } from '@nestjs/swagger';
import { TransactionStatus } from '../../common/enums';

export class PspAttempt {
  @ApiProperty({
    description: 'PSP name that was attempted',
    example: 'stripe',
  })
  psp: string;

  @ApiProperty({
    description: 'Whether the attempt was successful',
    example: false,
  })
  success: boolean;

  @ApiProperty({
    description: 'Error message if failed',
    example: 'PSP is down',
    required: false,
  })
  error?: string;

  @ApiProperty({
    description: 'Timestamp of the attempt',
    example: '2024-01-15T10:30:00Z',
  })
  attempted_at: Date;
}

export class PspPaymentResultDto {
  @ApiProperty({
    description: 'Transaction ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  transaction_id: string;

  @ApiProperty({
    description: 'Transaction status',
    enum: TransactionStatus,
    example: TransactionStatus.COMPLETED,
  })
  status: TransactionStatus;

  @ApiProperty({
    description: 'PSP that successfully processed the payment',
    example: 'paypal',
  })
  psp_used: string;

  @ApiProperty({
    description: 'PSP reference/transaction ID from the provider',
    example: 'pi_3MtwBwLkdIwHu7ix28a3tqPa',
    required: false,
  })
  psp_reference?: string;

  @ApiProperty({
    description: 'List of all PSP attempts made',
    type: [PspAttempt],
  })
  attempts: PspAttempt[];

  @ApiProperty({
    description: 'Total time taken to process in milliseconds',
    example: 1245,
  })
  processing_time_ms: number;

  @ApiProperty({
    description: 'Error message if all PSPs failed',
    required: false,
  })
  error_message?: string;
}
