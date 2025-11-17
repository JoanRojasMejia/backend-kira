import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FeeApplicationType, FeeType } from '../common/enums';
import { FeeRule } from '../entities/fee-rule.entity';
import { CalculateFeeDto } from './dto/calculate-fee.dto';
import {
  AppliedFeeRule,
  FeeCalculationResultDto,
} from './dto/fee-calculation-result.dto';

@Injectable()
export class FeeCalculatorService {
  private readonly logger = new Logger(FeeCalculatorService.name);

  constructor(
    @InjectRepository(FeeRule)
    private readonly feeRuleRepository: Repository<FeeRule>,
  ) {}

  /**
   * Calculate total fees based on transaction amount and applicable fee rules
   */
  async calculateFee(
    calculateFeeDto: CalculateFeeDto,
  ): Promise<FeeCalculationResultDto> {
    const { amount, transaction_number } = calculateFeeDto;

    // Find all applicable fee rules for this transaction
    const applicableRules = await this.findApplicableRules(
      amount,
      transaction_number,
    );

    this.logger.debug(
      `Found ${applicableRules.length} applicable fee rules for transaction #${transaction_number} with amount ${amount}`,
    );

    // Calculate fee for each applicable rule
    const appliedRules: AppliedFeeRule[] = [];
    let totalFee = 0;

    for (const rule of applicableRules) {
      const feeAmount = this.calculateFeeForRule(rule, calculateFeeDto);

      appliedRules.push({
        id: rule.id,
        type: rule.type,
        application_type: rule.application_type,
        value: rule.value,
        fee_amount: feeAmount,
        description: rule.description || undefined,
      });

      totalFee += feeAmount;
    }

    // Round total fee to 2 decimal places
    totalFee = Math.round(totalFee * 100) / 100;
    const finalAmount = Math.round((amount + totalFee) * 100) / 100;

    return {
      total_fee: totalFee,
      original_amount: amount,
      final_amount: finalAmount,
      applied_rules: appliedRules,
      transaction_number,
    };
  }

  /**
   * Find all active fee rules applicable to a specific transaction
   * Supports three application types:
   * - ALWAYS: Always applies
   * - TRANSACTION_NUMBER: Applies based on transaction number range
   * - AMOUNT_RANGE: Applies based on transaction amount range
   */
  private async findApplicableRules(
    amount: number,
    transactionNumber: number,
  ): Promise<FeeRule[]> {
    // Get all active rules
    const allActiveRules = await this.feeRuleRepository.find({
      where: { is_active: true },
      order: { priority: 'ASC', created_at: 'ASC' },
    });

    // Filter rules based on application type
    const applicableRules = allActiveRules.filter((rule) => {
      switch (rule.application_type) {
        case FeeApplicationType.ALWAYS:
          // Always applies
          return true;

        case FeeApplicationType.TRANSACTION_NUMBER: {
          // Check if transaction number is within range
          const fromTx = rule.applies_from_tx ?? Number.NEGATIVE_INFINITY;
          const toTx = rule.applies_to_tx ?? Number.POSITIVE_INFINITY;
          return transactionNumber >= fromTx && transactionNumber <= toTx;
        }

        case FeeApplicationType.AMOUNT_RANGE: {
          // Check if amount is within range
          const fromAmount =
            rule.applies_from_amount ?? Number.NEGATIVE_INFINITY;
          const toAmount = rule.applies_to_amount ?? Number.POSITIVE_INFINITY;
          return amount >= fromAmount && amount <= toAmount;
        }

        default:
          this.logger.warn(
            `Unknown application type: ${String(rule.application_type)}`,
          );
          return false;
      }
    });

    this.logger.debug(
      `Filtered ${applicableRules.length} applicable rules from ${allActiveRules.length} active rules`,
    );

    return applicableRules;
  }

  /**
   * Calculate fee amount for a specific rule
   */
  private calculateFeeForRule(
    rule: FeeRule,
    calculateFeeDto: CalculateFeeDto,
  ): number {
    const { amount, currency_from, currency_to } = calculateFeeDto;

    switch (rule.type) {
      case FeeType.FIXED:
        return this.calculateFixedFee(rule);

      case FeeType.PERCENTAGE:
        return this.calculatePercentageFee(rule, amount);

      case FeeType.FX_SPREAD:
        return this.calculateFxSpreadFee(
          rule,
          amount,
          currency_from,
          currency_to,
        );

      default:
        this.logger.warn(`Unknown fee type: ${String(rule.type)}`);
        return 0;
    }
  }

  /**
   * Calculate fixed fee (returns the value directly)
   */
  private calculateFixedFee(rule: FeeRule): number {
    return Number(rule.value);
  }

  /**
   * Calculate percentage-based fee
   * Example: 2.5% of 1000 = 25
   */
  private calculatePercentageFee(rule: FeeRule, amount: number): number {
    const percentage = Number(rule.value);
    return (amount * percentage) / 100;
  }

  /**
   * Calculate FX spread fee (applied when converting currencies)
   * The spread is applied as a percentage of the transaction amount
   * Example: 1.5% spread on 1000 = 15
   */
  private calculateFxSpreadFee(
    rule: FeeRule,
    amount: number,
    currencyFrom?: string,
    currencyTo?: string,
  ): number {
    // Only apply FX spread if currencies are different
    if (currencyFrom && currencyTo && currencyFrom !== currencyTo) {
      const spread = Number(rule.value);
      return (amount * spread) / 100;
    }

    // No FX conversion needed, no spread applied
    this.logger.debug(
      'FX_SPREAD rule skipped: same currency or currencies not provided',
    );
    return 0;
  }

  /**
   * Get all active fee rules
   */
  async getAllActiveRules(): Promise<FeeRule[]> {
    return await this.feeRuleRepository.find({
      where: { is_active: true },
      order: { created_at: 'ASC' },
    });
  }

  /**
   * Get fee rule by ID
   */
  async getFeeRuleById(id: string): Promise<FeeRule | null> {
    return await this.feeRuleRepository.findOne({ where: { id } });
  }
}
