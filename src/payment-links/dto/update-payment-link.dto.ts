import { PartialType } from '@nestjs/swagger';
import { IsOptional, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { CreatePaymentLinkDto } from './create-payment-link.dto';
import { PaymentStatus } from '../../common/enums';

export class UpdatePaymentLinkDto extends PartialType(CreatePaymentLinkDto) {
  @ApiPropertyOptional({
    description: 'Payment link status',
    enum: PaymentStatus,
    example: PaymentStatus.COMPLETED,
  })
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;
}
