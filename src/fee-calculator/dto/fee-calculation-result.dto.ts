import { ApiProperty } from '@nestjs/swagger';
import { FeeApplicationType, FeeType } from '../../common/enums';

export class AppliedFeeRule {
  @ApiProperty({
    description: 'Fee rule ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  id: string;

  @ApiProperty({
    description: 'Type of fee applied',
    enum: FeeType,
    example: FeeType.PERCENTAGE,
  })
  type: FeeType;

  @ApiProperty({
    description: 'Application type of the rule',
    enum: FeeApplicationType,
    example: FeeApplicationType.AMOUNT_RANGE,
  })
  application_type: FeeApplicationType;

  @ApiProperty({
    description: 'Fee rule value',
    example: 2.5,
  })
  value: number;

  @ApiProperty({
    description: 'Calculated fee amount for this rule',
    example: 25.01,
  })
  fee_amount: number;

  @ApiProperty({
    description: 'Rule description (if available)',
    example: '1.5% fee for amounts between $1,000 and $10,000',
    required: false,
  })
  description?: string;
}

export class FeeCalculationResultDto {
  @ApiProperty({
    description: 'Total fee amount calculated',
    example: 25.01,
    type: Number,
  })
  total_fee: number;

  @ApiProperty({
    description: 'Original transaction amount',
    example: 1000.5,
    type: Number,
  })
  original_amount: number;

  @ApiProperty({
    description: 'Final amount including fees',
    example: 1025.51,
    type: Number,
  })
  final_amount: number;

  @ApiProperty({
    description: 'List of applied fee rules',
    type: [AppliedFeeRule],
    isArray: true,
  })
  applied_rules: AppliedFeeRule[];

  @ApiProperty({
    description: 'Transaction number used for calculation',
    example: 5,
    type: Number,
  })
  transaction_number: number;
}
