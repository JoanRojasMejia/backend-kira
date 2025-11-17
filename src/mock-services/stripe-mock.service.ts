import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { IPspProvider } from './interfaces/psp-provider.interface';
import {
  PspPaymentRequestDto,
  PspPaymentResponseDto,
} from './dto/psp-payment.dto';

/**
 * Mock Stripe PSP Service
 * Simulates Stripe payment processing API
 */
@Injectable()
export class StripeMockService implements IPspProvider {
  private readonly logger = new Logger(StripeMockService.name);
  private readonly providerName = 'stripe';

  // Mock in-memory storage for transactions
  private readonly transactions = new Map<string, PspPaymentResponseDto>();

  // Stripe typically has 95% success rate
  private readonly successRate = 0.95;

  getProviderName(): string {
    return this.providerName;
  }

  /**
   * Process a payment through Stripe
   */
  async processPayment(
    request: PspPaymentRequestDto,
  ): Promise<PspPaymentResponseDto> {
    const startTime = Date.now();

    this.logger.log(
      `Processing payment for ${request.amount} ${request.currency} (ref: ${request.merchant_reference})`,
    );

    // Simulate API delay (Stripe is typically fast: 100-300ms)
    await this.simulateDelay(100, 300);

    // Generate Stripe-style transaction ID
    const transactionId = this.generateStripeTransactionId();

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
      // Simulate different failure scenarios
      const errorScenarios = [
        {
          code: 'card_declined',
          message: 'Your card was declined',
        },
        {
          code: 'insufficient_funds',
          message: 'Insufficient funds',
        },
        {
          code: 'expired_card',
          message: 'Your card has expired',
        },
        {
          code: 'processing_error',
          message: 'An error occurred while processing your card',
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
    await this.simulateDelay(50, 150);

    const transaction = this.transactions.get(transactionId);

    if (!transaction) {
      throw new NotFoundException(
        `Transaction ${transactionId} not found in Stripe`,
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
    await this.simulateDelay(150, 350);

    const originalTransaction = this.transactions.get(transactionId);

    if (!originalTransaction) {
      throw new NotFoundException(
        `Transaction ${transactionId} not found in Stripe`,
      );
    }

    if (originalTransaction.status !== 'succeeded') {
      throw new Error('Can only refund succeeded payments');
    }

    const refundAmount = amount || originalTransaction.amount;

    if (refundAmount > originalTransaction.amount) {
      throw new Error('Refund amount cannot exceed original payment amount');
    }

    const refundId = this.generateStripeRefundId();

    const refundResponse: PspPaymentResponseDto = {
      transaction_id: refundId,
      status: 'succeeded',
      amount: refundAmount,
      currency: originalTransaction.currency,
      provider: this.providerName,
      processing_time_ms: 200,
      timestamp: new Date(),
    };

    this.logger.log(`Refund succeeded: ${refundId}`);

    return refundResponse;
  }

  /**
   * Generate Stripe-style payment intent ID
   * Format: pi_[random alphanumeric]
   */
  private generateStripeTransactionId(): string {
    const randomStr = this.generateRandomString(24);
    return `pi_${randomStr}`;
  }

  /**
   * Generate Stripe-style refund ID
   * Format: re_[random alphanumeric]
   */
  private generateStripeRefundId(): string {
    const randomStr = this.generateRandomString(24);
    return `re_${randomStr}`;
  }

  /**
   * Generate random alphanumeric string
   */
  private generateRandomString(length: number): string {
    const chars =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Simulate API delay
   */
  private async simulateDelay(minMs: number, maxMs: number): Promise<void> {
    const delay = minMs + Math.random() * (maxMs - minMs);
    return new Promise((resolve) => setTimeout(resolve, delay));
  }
}
