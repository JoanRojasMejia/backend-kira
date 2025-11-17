import { IsString, IsNotEmpty, IsNumber, IsPositive } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ProcessPaymentDto {
  @ApiProperty({
    description: 'Payment link ID to process',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsNotEmpty()
  payment_link_id: string;

  @ApiProperty({
    description: 'Payment token from PSP SDK (e.g., Stripe token, PayPal order ID)',
    example: 'tok_1MtwBwLkdIwHu7ix2QN0VQ7r',
  })
  @IsString()
  @IsNotEmpty()
  payment_token: string;

  @ApiProperty({
    description: 'Amount in USD',
    example: 1000.5,
  })
  @IsNumber()
  @IsPositive()
  amount_usd: number;

  @ApiProperty({
    description: 'Amount in MXN (converted)',
    example: 17509.25,
  })
  @IsNumber()
  @IsPositive()
  amount_mxn: number;

  @ApiProperty({
    description: 'Total fees calculated',
    example: 25.5,
  })
  @IsNumber()
  fees_total: number;
}
