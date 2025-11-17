import {
  IsNumber,
  IsPositive,
  IsInt,
  IsOptional,
  IsString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CalculateFeeDto {
  @ApiProperty({
    description: 'Transaction amount to calculate fee for',
    example: 1000.5,
    type: Number,
  })
  @IsNumber()
  @IsPositive()
  amount: number;

  @ApiProperty({
    description:
      'Transaction number/count for determining applicable fee rules',
    example: 5,
    type: Number,
  })
  @IsInt()
  @IsPositive()
  transaction_number: number;

  @ApiPropertyOptional({
    description: 'Source currency code (for FX_SPREAD calculations)',
    example: 'USD',
    type: String,
  })
  @IsOptional()
  @IsString()
  currency_from?: string;

  @ApiPropertyOptional({
    description: 'Target currency code (for FX_SPREAD calculations)',
    example: 'EUR',
    type: String,
  })
  @IsOptional()
  @IsString()
  currency_to?: string;
}
