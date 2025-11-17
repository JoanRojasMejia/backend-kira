import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction } from '../entities/transaction.entity';
import { TransactionStatus } from '../common/enums';
import { CircuitBreakerService } from './circuit-breaker.service';
import { ProcessPaymentDto } from './dto/process-payment.dto';
import { PspPaymentResultDto, PspAttempt } from './dto/payment-result.dto';

/**
 * PSP Orchestration Service
 * Handles payment routing across multiple PSPs with intelligent failover
 */
@Injectable()
export class PspOrchestrationService {
  private readonly logger = new Logger(PspOrchestrationService.name);

  // List of available PSPs (in production, this could come from config/database)
  private readonly AVAILABLE_PSPS = ['stripe', 'adyen'];

  // Maximum retry attempts across all PSPs
  private readonly MAX_TOTAL_ATTEMPTS = 3;

  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    private readonly circuitBreakerService: CircuitBreakerService,
  ) {}

  /**
   * Process a payment with automatic PSP selection and failover
   */
  async processPayment(
    processPaymentDto: ProcessPaymentDto,
  ): Promise<PspPaymentResultDto> {
    const startTime = Date.now();
    const attempts: PspAttempt[] = [];

    this.logger.log(
      `Starting payment processing for payment_link_id: ${processPaymentDto.payment_link_id}`,
    );

    // Get available PSPs sorted by health
    const availablePsps = await this.circuitBreakerService.getAvailablePsps();

    if (availablePsps.length === 0) {
      this.logger.error('No PSPs available to process payment');
      throw new BadRequestException(
        'No payment service providers available at this time',
      );
    }

    this.logger.log(
      `Available PSPs: ${availablePsps.join(', ')} (${availablePsps.length} total)`,
    );

    let transaction: Transaction | null = null;
    let lastError = '';

    // Try each available PSP
    for (
      let i = 0;
      i < Math.min(availablePsps.length, this.MAX_TOTAL_ATTEMPTS);
      i++
    ) {
      const psp = availablePsps[i];
      const attemptStartTime = Date.now();

      this.logger.log(`Attempt ${i + 1}: Trying PSP ${psp}`);

      try {
        // Create transaction record
        transaction = await this.createTransaction(processPaymentDto, psp);

        // Attempt to process payment with this PSP
        const success = await this.callPspApi(psp, transaction);

        if (success) {
          // Reload transaction to ensure all fields are present
          transaction = await this.transactionRepository.findOne({
            where: { id: transaction.id },
          });

          if (!transaction) {
            throw new Error('Transaction not found after processing');
          }

          // Payment successful
          transaction.status = TransactionStatus.COMPLETED;
          transaction.processed_at = new Date();
          transaction.psp_reference = this.generatePspReference(psp);
          await this.transactionRepository.save(transaction);

          // Record success in circuit breaker
          await this.circuitBreakerService.recordSuccess(psp);

          // Record successful attempt
          attempts.push({
            psp,
            success: true,
            attempted_at: new Date(attemptStartTime),
          });

          this.logger.log(
            `Payment successfully processed by ${psp} (transaction: ${transaction.id})`,
          );

          return {
            transaction_id: transaction.id,
            status: TransactionStatus.COMPLETED,
            psp_used: psp,
            psp_reference: transaction.psp_reference,
            attempts,
            processing_time_ms: Date.now() - startTime,
          };
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        lastError = errorMessage;

        this.logger.error(
          `PSP ${psp} failed: ${errorMessage}`,
          error instanceof Error ? error.stack : undefined,
        );

        // Record failure in circuit breaker
        await this.circuitBreakerService.recordFailure(psp, errorMessage);

        // Update transaction status if it was created
        if (transaction) {
          // Reload transaction to ensure all fields are present
          const reloadedTransaction = await this.transactionRepository.findOne({
            where: { id: transaction.id },
          });

          if (reloadedTransaction) {
            reloadedTransaction.status = TransactionStatus.FAILED;
            reloadedTransaction.error_message = errorMessage;
            await this.transactionRepository.save(reloadedTransaction);
            transaction = reloadedTransaction;
          }
        }

        // Record failed attempt
        attempts.push({
          psp,
          success: false,
          error: errorMessage,
          attempted_at: new Date(attemptStartTime),
        });

        // Continue to next PSP
        continue;
      }
    }

    // All PSPs failed
    this.logger.error(
      `All PSPs failed for payment_link_id: ${processPaymentDto.payment_link_id}`,
    );

    // Create final failed transaction if none was created
    if (!transaction) {
      transaction = await this.createTransaction(
        processPaymentDto,
        'none_available',
      );
      transaction.status = TransactionStatus.FAILED;
      transaction.error_message = 'All PSPs failed';
      await this.transactionRepository.save(transaction);
    }

    return {
      transaction_id: transaction.id,
      status: TransactionStatus.FAILED,
      psp_used: 'none',
      attempts,
      processing_time_ms: Date.now() - startTime,
      error_message: `All payment providers failed. Last error: ${lastError}`,
    };
  }

  /**
   * Create a transaction record in the database
   */
  private async createTransaction(
    dto: ProcessPaymentDto,
    psp: string,
  ): Promise<Transaction> {
    const transaction = this.transactionRepository.create({
      payment_link_id: dto.payment_link_id,
      psp,
      status: TransactionStatus.PENDING,
      amount_usd: dto.amount_usd,
      amount_mxn: dto.amount_mxn,
      fees_total: dto.fees_total,
      payment_token: dto.payment_token,
    });

    return await this.transactionRepository.save(transaction);
  }

  /**
   * Simulate calling a PSP API
   * In production, this would make actual HTTP calls to PSP endpoints using the payment_token
   * Example for Stripe: stripe.charges.create({ amount, currency, source: transaction.payment_token })
   * Example for PayPal: paypal.payment.execute(transaction.payment_token, payerId)
   */
  private async callPspApi(
    psp: string,
    transaction: Transaction,
  ): Promise<boolean> {
    // Update transaction status to processing using update query to avoid issues
    await this.transactionRepository.update(transaction.id, {
      status: TransactionStatus.PROCESSING,
    });

    // In production, you would use transaction.payment_token here:
    // const result = await stripe.charges.create({
    //   amount: transaction.amount_usd * 100,
    //   currency: 'usd',
    //   source: transaction.payment_token,
    // });

    // Simulate API call delay
    await this.sleep(100 + Math.random() * 400);

    // Simulate different success rates for different PSPs
    const successRates: Record<string, number> = {
      stripe: 0.95, // 95% success rate
      adyen: 0.85, // 85% success rate
    };

    const successRate = successRates[psp] || 0.5;
    const isSuccess = Math.random() < successRate;

    if (!isSuccess) {
      throw new Error(`PSP ${psp} returned error: Payment declined`);
    }

    return true;
  }

  /**
   * Generate a mock PSP reference
   */
  private generatePspReference(psp: string): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    return `${psp}_${timestamp}_${random}`;
  }

  /**
   * Sleep utility for simulating API delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Get transaction by ID
   */
  async getTransaction(id: string): Promise<Transaction | null> {
    return await this.transactionRepository.findOne({
      where: { id },
      relations: ['payment_link'],
    });
  }

  /**
   * Get all transactions for a payment link
   */
  async getTransactionsByPaymentLink(
    paymentLinkId: string,
  ): Promise<Transaction[]> {
    return await this.transactionRepository.find({
      where: { payment_link_id: paymentLinkId },
      order: { created_at: 'DESC' },
    });
  }
}
