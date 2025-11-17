import { IsString, IsNumber, IsPositive, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class FxConversionRequestDto {
  @ApiProperty({
    description: 'Source currency code (ISO 4217)',
    example: 'USD',
    minLength: 3,
    maxLength: 3,
  })
  @IsString()
  @Length(3, 3)
  from_currency: string;

  @ApiProperty({
    description: 'Target currency code (ISO 4217)',
    example: 'MXN',
    minLength: 3,
    maxLength: 3,
  })
  @IsString()
  @Length(3, 3)
  to_currency: string;

  @ApiProperty({
    description: 'Amount to convert',
    example: 1000.0,
  })
  @IsNumber()
  @IsPositive()
  amount: number;
}

export class FxConversionResponseDto {
  @ApiProperty({
    description: 'Source currency code',
    example: 'USD',
  })
  from_currency: string;

  @ApiProperty({
    description: 'Target currency code',
    example: 'MXN',
  })
  to_currency: string;

  @ApiProperty({
    description: 'Original amount',
    example: 1000.0,
  })
  amount: number;

  @ApiProperty({
    description: 'Converted amount',
    example: 17500.0,
  })
  converted_amount: number;

  @ApiProperty({
    description: 'Exchange rate used',
    example: 17.5,
  })
  exchange_rate: number;

  @ApiProperty({
    description: 'Timestamp of conversion',
    example: '2024-01-16T10:30:00Z',
  })
  timestamp: Date;

  @ApiProperty({
    description: 'Rate source/provider',
    example: 'Mock FX Service',
  })
  rate_source: string;
}
