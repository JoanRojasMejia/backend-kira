import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentStatus, TransactionStatus } from '../common/enums';
import { PaymentLink } from '../entities/payment-link.entity';
import { Transaction } from '../entities/transaction.entity';
import { FeeCalculatorService } from '../fee-calculator/fee-calculator.service';
import { FxMockService } from '../mock-services/fx-mock.service';
import { PspOrchestrationService } from '../psp-orchestration/psp-orchestration.service';
import { CreatePaymentLinkDto } from './dto/create-payment-link.dto';
import { PaymentResultDto } from './dto/payment-result.dto';
import { UpdatePaymentLinkDto } from './dto/update-payment-link.dto';

@Injectable()
export class PaymentLinksService {
  private readonly logger = new Logger(PaymentLinksService.name);

  constructor(
    @InjectRepository(PaymentLink)
    private readonly paymentLinkRepository: Repository<PaymentLink>,
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    private readonly feeCalculatorService: FeeCalculatorService,
    private readonly fxMockService: FxMockService,
    private readonly pspOrchestrationService: PspOrchestrationService,
  ) {}

  async create(
    createPaymentLinkDto: CreatePaymentLinkDto,
  ): Promise<PaymentLink> {
    const paymentLink = this.paymentLinkRepository.create({
      ...createPaymentLinkDto,
      expires_at: createPaymentLinkDto.expires_at
        ? new Date(createPaymentLinkDto.expires_at)
        : null,
      status: PaymentStatus.PENDING,
    });

    return await this.paymentLinkRepository.save(paymentLink);
  }

  async findAll(): Promise<PaymentLink[]> {
    return await this.paymentLinkRepository.find({
      relations: ['transactions'],
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: string): Promise<PaymentLink> {
    const paymentLink = await this.paymentLinkRepository.findOne({
      where: { id },
      relations: ['transactions', 'webhook_events'],
    });

    if (!paymentLink) {
      throw new NotFoundException(`Payment link with ID ${id} not found`);
    }

    return paymentLink;
  }

  async findByMerchant(merchantId: string): Promise<PaymentLink[]> {
    return await this.paymentLinkRepository.find({
      where: { merchant_id: merchantId },
      relations: ['transactions'],
      order: { created_at: 'DESC' },
    });
  }

  async update(
    id: string,
    updatePaymentLinkDto: UpdatePaymentLinkDto,
  ): Promise<PaymentLink> {
    const paymentLink = await this.findOne(id);

    if (updatePaymentLinkDto.expires_at !== undefined) {
      paymentLink.expires_at = updatePaymentLinkDto.expires_at
        ? new Date(updatePaymentLinkDto.expires_at)
        : null;
    }

    Object.assign(paymentLink, {
      ...updatePaymentLinkDto,
      expires_at: paymentLink.expires_at,
    });

    return await this.paymentLinkRepository.save(paymentLink);
  }

  async remove(id: string): Promise<void> {
    const paymentLink = await this.findOne(id);
    await this.paymentLinkRepository.remove(paymentLink);
  }

  async findExpired(): Promise<PaymentLink[]> {
    const now = new Date();
    return await this.paymentLinkRepository
      .createQueryBuilder('paymentLink')
      .where('paymentLink.expires_at < :now', { now })
      .andWhere('paymentLink.status = :status', {
        status: PaymentStatus.PENDING,
      })
      .getMany();
  }

  async markAsExpired(paymentLinks: PaymentLink[]): Promise<void> {
    await Promise.all(
      paymentLinks.map(async (link) => {
        link.status = PaymentStatus.EXPIRED;
        return this.paymentLinkRepository.save(link);
      }),
    );
  }

  /**
   * Process payment for a specific payment link with payment token
   * @param id - Payment link ID
   * @param paymentToken - Payment token from frontend PSP SDK (Stripe, PayPal, Adyen)
   */
  async processPayment(
    id: string,
    paymentToken: string,
  ): Promise<PaymentResultDto> {
    const startTime = Date.now();

    // Get payment link
    const paymentLink = await this.findOne(id);

    // Validate payment link status
    if (paymentLink.status !== PaymentStatus.PENDING) {
      throw new BadRequestException(
        `Cannot process payment for payment link with status: ${paymentLink.status}`,
      );
    }

    // Check if payment link has expired
    if (paymentLink.expires_at && paymentLink.expires_at < new Date()) {
      throw new BadRequestException('Payment link has expired');
    }

    this.logger.log(
      `Processing payment for payment link: ${id} with token: ${paymentToken.substring(0, 10)}...`,
    );

    try {
      // 1. Calculate transaction number automatically
      const transactionNumber = await this.calculateTransactionNumber(
        paymentLink.merchant_id,
      );

      // 2. Calculate fees
      const feeCalculation = await this.feeCalculatorService.calculateFee({
        amount: paymentLink.amount_usd,
        currency_from: paymentLink.currency_from,
        currency_to: paymentLink.currency_to,
        transaction_number: transactionNumber,
      });

      this.logger.debug(
        `Fee calculation result: ${JSON.stringify(feeCalculation)}`,
      );

      // 3. Convert currency if needed
      let convertedAmount = paymentLink.amount_usd;
      if (paymentLink.currency_from !== paymentLink.currency_to) {
        const fxResult = await this.fxMockService.convertCurrency({
          amount: paymentLink.amount_usd,
          from_currency: paymentLink.currency_from,
          to_currency: paymentLink.currency_to,
        });
        convertedAmount = fxResult.converted_amount;
      }

      // 4. Process payment through PSP orchestration
      const pspResult = await this.pspOrchestrationService.processPayment({
        payment_link_id: id,
        payment_token: paymentToken,
        amount_usd: paymentLink.amount_usd,
        amount_mxn: convertedAmount,
        fees_total: feeCalculation.total_fee,
      });

      // 5. Update payment link status if payment successful
      if (pspResult.status === TransactionStatus.COMPLETED) {
        await this.paymentLinkRepository.update(id, {
          status: PaymentStatus.COMPLETED,
        });
      } else {
        await this.paymentLinkRepository.update(id, {
          status: PaymentStatus.FAILED,
        });
      }

      // 6. Return result to frontend
      return {
        status:
          pspResult.status === TransactionStatus.COMPLETED
            ? 'success'
            : 'failed',
        transaction_id: pspResult.transaction_id,
        original_amount: paymentLink.amount_usd,
        fees: feeCalculation.total_fee,
        total_amount: feeCalculation.final_amount,
        psp_used: pspResult.psp_used,
        transaction_status: pspResult.status,
        psp_reference: pspResult.psp_reference,
        error_message: pspResult.error_message,
        processing_time_ms: Date.now() - startTime,
      };
    } catch (error) {
      this.logger.error(`Payment processing failed for ${id}:`, error);

      // Mark payment link as failed
      await this.paymentLinkRepository.update(id, {
        status: PaymentStatus.FAILED,
      });

      return {
        status: 'failed',
        transaction_id: '',
        original_amount: paymentLink.amount_usd,
        fees: 0,
        total_amount: paymentLink.amount_usd,
        psp_used: 'none',
        transaction_status: TransactionStatus.FAILED,
        error_message: error instanceof Error ? error.message : 'Unknown error',
        processing_time_ms: Date.now() - startTime,
      };
    }
  }

  /**
   * Calculate the next transaction number for a merchant
   * Based on the count of all transactions for payment links of this merchant
   */
  private async calculateTransactionNumber(
    merchantId: string,
  ): Promise<number> {
    // Get all payment link IDs for this merchant
    const merchantPaymentLinks = await this.paymentLinkRepository.find({
      where: { merchant_id: merchantId },
      select: ['id'],
    });

    const paymentLinkIds = merchantPaymentLinks.map((pl) => pl.id);

    if (paymentLinkIds.length === 0) {
      return 1; // First transaction for this merchant
    }

    // Count all transactions for this merchant's payment links
    const transactionCount = await this.transactionRepository
      .createQueryBuilder('transaction')
      .where('transaction.payment_link_id IN (:...paymentLinkIds)', {
        paymentLinkIds,
      })
      .getCount();

    return transactionCount + 1;
  }
}
