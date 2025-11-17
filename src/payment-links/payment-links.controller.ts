import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreatePaymentLinkDto } from './dto/create-payment-link.dto';
import { PaymentResultDto } from './dto/payment-result.dto';
import { PaymentLinkPaymentDto } from './dto/process-payment.dto';
import { UpdatePaymentLinkDto } from './dto/update-payment-link.dto';
import { PaymentLinksService } from './payment-links.service';

@ApiTags('payment-links')
@Controller('payment-links')
export class PaymentLinksController {
  constructor(private readonly paymentLinksService: PaymentLinksService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new payment link' })
  @ApiBody({ type: CreatePaymentLinkDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Payment link created successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  create(@Body() createPaymentLinkDto: CreatePaymentLinkDto) {
    return this.paymentLinksService.create(createPaymentLinkDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all payment links or filter by merchant' })
  @ApiQuery({
    name: 'merchant_id',
    required: false,
    description: 'Filter by merchant ID',
    example: 'merchant_123',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Payment links retrieved successfully',
  })
  findAll(@Query('merchant_id') merchantId?: string) {
    if (merchantId) {
      return this.paymentLinksService.findByMerchant(merchantId);
    }
    return this.paymentLinksService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get payment link by ID' })
  @ApiParam({
    name: 'id',
    description: 'Payment link UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Payment link found',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Payment link not found',
  })
  findOne(@Param('id') id: string) {
    return this.paymentLinksService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update payment link' })
  @ApiParam({
    name: 'id',
    description: 'Payment link UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiBody({ type: UpdatePaymentLinkDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Payment link updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Payment link not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  update(
    @Param('id') id: string,
    @Body() updatePaymentLinkDto: UpdatePaymentLinkDto,
  ) {
    return this.paymentLinksService.update(id, updatePaymentLinkDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete payment link' })
  @ApiParam({
    name: 'id',
    description: 'Payment link UUID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Payment link deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Payment link not found',
  })
  remove(@Param('id') id: string) {
    return this.paymentLinksService.remove(id);
  }

  @Post('pay')
  @ApiOperation({
    summary: 'Process payment for a payment link',
    description:
      'Calculates fees, processes payment with PSP orchestration (Stripe, Adyen, PayPal), and returns transaction result immediately',
  })
  @ApiBody({ type: PaymentLinkPaymentDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Payment processed successfully',
    type: PaymentResultDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Payment link not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Payment link expired or invalid status',
  })
  async processPayment(
    @Body() processPaymentDto: PaymentLinkPaymentDto,
  ): Promise<PaymentResultDto> {
    return this.paymentLinksService.processPayment(
      processPaymentDto.payment_link_id,
      processPaymentDto.payment_token,
    );
  }

  @Post('expire-old')
  @ApiOperation({
    summary: 'Mark expired payment links as expired',
    description:
      'Batch operation to find and mark all expired payment links with EXPIRED status',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Expired links processed successfully',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: 'Marked 5 payment links as expired',
        },
        count: { type: 'number', example: 5 },
      },
    },
  })
  async expireOldLinks() {
    const expiredLinks = await this.paymentLinksService.findExpired();
    await this.paymentLinksService.markAsExpired(expiredLinks);
    return {
      message: `Marked ${expiredLinks.length} payment links as expired`,
      count: expiredLinks.length,
    };
  }
}
