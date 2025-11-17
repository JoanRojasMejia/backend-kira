import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { IPspProvider } from './interfaces/psp-provider.interface';
import {
  PspPaymentRequestDto,
  PspPaymentResponseDto,
} from './dto/psp-payment.dto';

/**
 * Mock Adyen PSP Service
 * Simulates Adyen payment processing API
 */
@Injectable()
export class AdyenMockService implements IPspProvider {
  private readonly logger = new Logger(AdyenMockService.name);
  private readonly providerName = 'adyen';

  // Mock in-memory storage for transactions
  private readonly transactions = new Map<string, PspPaymentResponseDto>();

  // Adyen typically has 85% success rate
  private readonly successRate = 0.85;

  getProviderName(): string {
    return this.providerName;
  }

  /**
   * Process a payment through Adyen
   */
  async processPayment(
    request: PspPaymentRequestDto,
  ): Promise<PspPaymentResponseDto> {
    const startTime = Date.now();

    this.logger.log(
      `Processing payment for ${request.amount} ${request.currency} (ref: ${request.merchant_reference})`,
    );

    // Simulate API delay (Adyen is moderate to slow: 300-700ms)
    await this.simulateDelay(300, 700);

    // Generate Adyen-style PSP reference
    const transactionId = this.generateAdyenPspReference();

    // Simulate random success/failure based on success rate
    const isSuccess = Math.random() < this.successRate;

    let response: PspPaymentResponseDto;

    if (isSuccess) {
      response = {
        transaction_id: transactionId,
        status: 'succeeded',
        amount: request.amount,
        currency: request.currency,
        provider: this.providerName,
        processing_time_ms: Date.now() - startTime,
        timestamp: new Date(),
      };

      this.logger.log(`Payment succeeded: ${transactionId}`);
    } else {
      // Simulate different Adyen failure scenarios
      const errorScenarios = [
        {
          code: 'DECLINED',
          message: 'The payment was declined',
        },
        {
          code: 'FRAUD',
          message: 'The payment was flagged as fraudulent',
        },
        {
          code: 'INSUFFICIENT_BALANCE',
          message: 'Not enough balance',
        },
        {
          code: 'ACQUIRER_ERROR',
          message: 'The acquirer returned an error',
        },
        {
          code: 'BLOCKED_CARD',
          message: 'The card is blocked',
        },
      ];

      const error =
        errorScenarios[Math.floor(Math.random() * errorScenarios.length)];

      response = {
        transaction_id: transactionId,
        status: 'failed',
        amount: request.amount,
        currency: request.currency,
        provider: this.providerName,
        processing_time_ms: Date.now() - startTime,
        error_message: error.message,
        error_code: error.code,
        timestamp: new Date(),
      };

      this.logger.warn(
        `Payment failed: ${transactionId} - ${error.code}: ${error.message}`,
      );
    }

    // Store transaction for later retrieval
    this.transactions.set(transactionId, response);

    return response;
  }

  /**
   * Get payment status by transaction ID
   */
  async getPaymentStatus(
    transactionId: string,
  ): Promise<PspPaymentResponseDto> {
    this.logger.log(`Retrieving payment status for: ${transactionId}`);

    // Simulate API delay
    await this.simulateDelay(150, 300);

    const transaction = this.transactions.get(transactionId);

    if (!transaction) {
      throw new NotFoundException(
        `Transaction ${transactionId} not found in Adyen`,
      );
    }

    return transaction;
  }

  /**
   * Refund a payment
   */
  async refundPayment(
    transactionId: string,
    amount?: number,
  ): Promise<PspPaymentResponseDto> {
    this.logger.log(
      `Processing refund for transaction: ${transactionId}${amount ? ` (amount: ${amount})` : ''}`,
    );

    // Simulate API delay
    await this.simulateDelay(400, 800);

    const originalTransaction = this.transactions.get(transactionId);

    if (!originalTransaction) {
      throw new NotFoundException(
        `Transaction ${transactionId} not found in Adyen`,
      );
    }

    if (originalTransaction.status !== 'succeeded') {
      throw new Error('Can only refund succeeded payments');
    }

    const refundAmount = amount || originalTransaction.amount;

    if (refundAmount > originalTransaction.amount) {
      throw new Error('Refund amount cannot exceed original payment amount');
    }

    const refundId = this.generateAdyenPspReference();

    const refundResponse: PspPaymentResponseDto = {
      transaction_id: refundId,
      status: 'succeeded',
      amount: refundAmount,
      currency: originalTransaction.currency,
      provider: this.providerName,
      processing_time_ms: 400,
      timestamp: new Date(),
    };

    this.logger.log(`Refund succeeded: ${refundId}`);

    return refundResponse;
  }

  /**
   * Generate Adyen-style PSP reference
   * Format: [16 digits]
   */
  private generateAdyenPspReference(): string {
    let reference = '';
    for (let i = 0; i < 16; i++) {
      reference += Math.floor(Math.random() * 10);
    }
    return reference;
  }

  /**
   * Simulate API delay
   */
  private async simulateDelay(minMs: number, maxMs: number): Promise<void> {
    const delay = minMs + Math.random() * (maxMs - minMs);
    return new Promise((resolve) => setTimeout(resolve, delay));
  }
}
