import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  NotFoundException,
  Patch,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { PspOrchestrationService } from './psp-orchestration.service';
import { CircuitBreakerService } from './circuit-breaker.service';
import { ProcessPaymentDto } from './dto/process-payment.dto';
import { PspPaymentResultDto } from './dto/payment-result.dto';
import { Transaction } from '../entities/transaction.entity';
import { PspHealth } from '../entities/psp-health.entity';

@ApiTags('psp-orchestration')
@Controller('psp-orchestration')
export class PspOrchestrationController {
  constructor(
    private readonly pspOrchestrationService: PspOrchestrationService,
    private readonly circuitBreakerService: CircuitBreakerService,
  ) {}

  @Post('process')
  @ApiOperation({
    summary: 'Process a payment with automatic PSP selection',
    description:
      'Processes a payment by automatically selecting the best available PSP. Implements intelligent failover if the selected PSP fails.',
  })
  @ApiResponse({
    status: 201,
    description: 'Payment processed successfully or failed after all retries',
    type: PspPaymentResultDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid payment data or no PSPs available',
  })
  async processPayment(
    @Body() processPaymentDto: ProcessPaymentDto,
  ): Promise<PspPaymentResultDto> {
    return await this.pspOrchestrationService.processPayment(processPaymentDto);
  }

  @Get('transactions/:id')
  @ApiOperation({
    summary: 'Get transaction by ID',
    description: 'Retrieves a specific transaction with its details',
  })
  @ApiParam({
    name: 'id',
    description: 'Transaction ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'Transaction found',
    type: Transaction,
  })
  @ApiResponse({
    status: 404,
    description: 'Transaction not found',
  })
  async getTransaction(@Param('id') id: string): Promise<Transaction> {
    const transaction = await this.pspOrchestrationService.getTransaction(id);

    if (!transaction) {
      throw new NotFoundException(`Transaction with ID ${id} not found`);
    }

    return transaction;
  }

  @Get('transactions/payment-link/:paymentLinkId')
  @ApiOperation({
    summary: 'Get all transactions for a payment link',
    description:
      'Retrieves all transaction attempts for a specific payment link',
  })
  @ApiParam({
    name: 'paymentLinkId',
    description: 'Payment Link ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'List of transactions',
    type: [Transaction],
  })
  async getTransactionsByPaymentLink(
    @Param('paymentLinkId') paymentLinkId: string,
  ): Promise<Transaction[]> {
    return await this.pspOrchestrationService.getTransactionsByPaymentLink(
      paymentLinkId,
    );
  }

  @Get('health')
  @ApiOperation({
    summary: 'Get health status of all PSPs',
    description:
      'Returns the current health status, failure count, and last failure time for all PSPs',
  })
  @ApiResponse({
    status: 200,
    description: 'PSP health status retrieved',
    type: [PspHealth],
  })
  async getPspHealth(): Promise<PspHealth[]> {
    return await this.circuitBreakerService.getAllPspHealth();
  }

  @Get('health/available')
  @ApiOperation({
    summary: 'Get list of available PSPs',
    description:
      'Returns PSPs that are currently available for processing payments (respects circuit breaker state)',
  })
  @ApiResponse({
    status: 200,
    description: 'List of available PSP names',
    type: [String],
  })
  async getAvailablePsps(): Promise<string[]> {
    return await this.circuitBreakerService.getAvailablePsps();
  }

  @Patch('health/:psp/reset')
  @ApiOperation({
    summary: 'Reset PSP health to healthy state',
    description:
      'Manually resets a PSP health status to HEALTHY. Admin operation for recovery.',
  })
  @ApiParam({
    name: 'psp',
    description: 'PSP name',
    example: 'stripe',
  })
  @ApiResponse({
    status: 200,
    description: 'PSP health reset successfully',
    type: PspHealth,
  })
  async resetPspHealth(@Param('psp') psp: string): Promise<PspHealth> {
    return await this.circuitBreakerService.resetPspHealth(psp);
  }
}
