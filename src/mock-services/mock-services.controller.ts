import { Controller, Post, Get, Body, Param, Query } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { FxMockService } from './fx-mock.service';
import { StripeMockService } from './stripe-mock.service';
import { AdyenMockService } from './adyen-mock.service';
import {
  FxConversionRequestDto,
  FxConversionResponseDto,
} from './dto/fx-conversion.dto';
import {
  PspPaymentRequestDto,
  PspPaymentResponseDto,
} from './dto/psp-payment.dto';

@ApiTags('mock-services')
@Controller('mock-services')
export class MockServicesController {
  constructor(
    private readonly fxMockService: FxMockService,
    private readonly stripeMockService: StripeMockService,
    private readonly adyenMockService: AdyenMockService,
  ) {}

  // ==================== FX Service Endpoints ====================

  @Post('fx/convert')
  @ApiOperation({
    summary: 'Convert currency using mock FX service',
    description:
      'Simulates currency conversion with realistic exchange rates and spreads (Redis cached for 5 minutes)',
  })
  @ApiResponse({
    status: 200,
    description: 'Currency converted successfully',
    type: FxConversionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Unsupported currency',
  })
  async convertCurrency(
    @Body() request: FxConversionRequestDto,
  ): Promise<FxConversionResponseDto> {
    return await this.fxMockService.convertCurrency(request);
  }

  @Get('fx/rate')
  @ApiOperation({
    summary: 'Get exchange rate between two currencies',
    description:
      'Returns the current mock exchange rate (Redis cached for 5 minutes)',
  })
  @ApiQuery({
    name: 'from',
    description: 'Source currency code',
    example: 'USD',
  })
  @ApiQuery({
    name: 'to',
    description: 'Target currency code',
    example: 'MXN',
  })
  @ApiResponse({
    status: 200,
    description: 'Exchange rate retrieved',
  })
  async getExchangeRate(
    @Query('from') from: string,
    @Query('to') to: string,
  ): Promise<{ rate: number; from: string; to: string }> {
    const rate = await this.fxMockService.getExchangeRate(from, to);
    return { rate, from, to };
  }

  @Get('fx/currencies')
  @ApiOperation({
    summary: 'Get list of supported currencies',
    description: 'Returns all currencies supported by the mock FX service',
  })
  @ApiResponse({
    status: 200,
    description: 'List of supported currencies',
  })
  getSupportedCurrencies(): { currencies: string[] } {
    return { currencies: this.fxMockService.getSupportedCurrencies() };
  }

  // ==================== Stripe Mock Endpoints ====================

  @Post('stripe/payment')
  @ApiOperation({
    summary: 'Process payment through mock Stripe',
    description: 'Simulates Stripe payment processing (95% success rate)',
  })
  @ApiResponse({
    status: 200,
    description: 'Payment processed',
    type: PspPaymentResponseDto,
  })
  async processStripePayment(
    @Body() request: PspPaymentRequestDto,
  ): Promise<PspPaymentResponseDto> {
    return await this.stripeMockService.processPayment(request);
  }

  @Get('stripe/payment/:id')
  @ApiOperation({
    summary: 'Get Stripe payment status',
    description: 'Retrieves payment status by transaction ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Stripe transaction ID',
    example: 'pi_3MtwBwLkdIwHu7ix28a3tqPa',
  })
  @ApiResponse({
    status: 200,
    description: 'Payment status retrieved',
    type: PspPaymentResponseDto,
  })
  async getStripePaymentStatus(
    @Param('id') id: string,
  ): Promise<PspPaymentResponseDto> {
    return await this.stripeMockService.getPaymentStatus(id);
  }

  // ==================== Adyen Mock Endpoints ====================

  @Post('adyen/payment')
  @ApiOperation({
    summary: 'Process payment through mock Adyen',
    description: 'Simulates Adyen payment processing (85% success rate)',
  })
  @ApiResponse({
    status: 200,
    description: 'Payment processed',
    type: PspPaymentResponseDto,
  })
  async processAdyenPayment(
    @Body() request: PspPaymentRequestDto,
  ): Promise<PspPaymentResponseDto> {
    return await this.adyenMockService.processPayment(request);
  }

  @Get('adyen/payment/:id')
  @ApiOperation({
    summary: 'Get Adyen payment status',
    description: 'Retrieves payment status by transaction ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Adyen PSP reference',
    example: '8535233362345645',
  })
  @ApiResponse({
    status: 200,
    description: 'Payment status retrieved',
    type: PspPaymentResponseDto,
  })
  async getAdyenPaymentStatus(
    @Param('id') id: string,
  ): Promise<PspPaymentResponseDto> {
    return await this.adyenMockService.getPaymentStatus(id);
  }
}
