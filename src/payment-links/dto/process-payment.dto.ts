import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class PaymentLinkPaymentDto {
  @ApiProperty({
    description: 'Payment link UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  payment_link_id: string;

  @ApiProperty({
    description:
      'Payment token from PSP SDK (e.g., Stripe token, PayPal order ID, Adyen encrypted card data)',
    example: 'tok_1MtwBwLkdIwHu7ix2QN0VQ7r',
  })
  @IsString()
  @IsNotEmpty()
  payment_token: string;
}
