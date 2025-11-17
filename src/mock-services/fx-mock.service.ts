import {
  Injectable,
  Logger,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { type Cache } from 'cache-manager';
import {
  FxConversionRequestDto,
  FxConversionResponseDto,
} from './dto/fx-conversion.dto';
import { CACHE_TTL } from '../config/redis.config';

/**
 * Mock FX (Foreign Exchange) Service
 * Simulates currency conversion with realistic rates and spreads
 * Uses Redis cache to store exchange rates for 5 minutes
 */
@Injectable()
export class FxMockService {
  private readonly logger = new Logger(FxMockService.name);

  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

  // Mock exchange rates (base currency: USD)
  private readonly exchangeRates: Record<string, number> = {
    USD: 1.0,
    MXN: 17.5, // 1 USD = 17.5 MXN
    EUR: 0.92, // 1 USD = 0.92 EUR
    GBP: 0.79, // 1 USD = 0.79 GBP
    CAD: 1.35, // 1 USD = 1.35 CAD
    JPY: 149.5, // 1 USD = 149.5 JPY
    BRL: 4.95, // 1 USD = 4.95 BRL
  };

  // Simulated spread percentage (0.5% = realistic FX spread)
  private readonly spreadPercentage = 0.005;

  /**
   * Convert currency from one to another
   * Uses Redis cache to avoid recalculating rates for 5 minutes
   */
  async convertCurrency(
    request: FxConversionRequestDto,
  ): Promise<FxConversionResponseDto> {
    const { from_currency, to_currency, amount } = request;

    this.logger.log(`Converting ${amount} ${from_currency} to ${to_currency}`);

    // Validate currencies
    if (!this.exchangeRates[from_currency]) {
      throw new BadRequestException(
        `Unsupported source currency: ${from_currency}`,
      );
    }

    if (!this.exchangeRates[to_currency]) {
      throw new BadRequestException(
        `Unsupported target currency: ${to_currency}`,
      );
    }

    // Get rate from cache or calculate
    const rate = await this.getExchangeRate(from_currency, to_currency);

    // Calculate converted amount
    const convertedAmount = Math.round(amount * rate * 100) / 100;

    const response: FxConversionResponseDto = {
      from_currency,
      to_currency,
      amount,
      converted_amount: convertedAmount,
      exchange_rate: rate,
      timestamp: new Date(),
      rate_source: 'Mock FX Service (Redis cached)',
    };

    this.logger.log(
      `Converted ${amount} ${from_currency} = ${convertedAmount} ${to_currency} (rate: ${rate})`,
    );

    return response;
  }

  /**
   * Get exchange rate between two currencies
   * Checks Redis cache first, calculates and caches if not found
   */
  async getExchangeRate(
    fromCurrency: string,
    toCurrency: string,
  ): Promise<number> {
    if (!this.exchangeRates[fromCurrency]) {
      throw new BadRequestException(
        `Unsupported source currency: ${fromCurrency}`,
      );
    }

    if (!this.exchangeRates[toCurrency]) {
      throw new BadRequestException(
        `Unsupported target currency: ${toCurrency}`,
      );
    }

    // Create cache key
    const cacheKey = `fx_rate:${fromCurrency}:${toCurrency}`;

    // Try to get from cache
    const cachedRate = await this.cacheManager.get<number>(cacheKey);
    if (cachedRate !== null && cachedRate !== undefined) {
      this.logger.debug(`Cache HIT: ${cacheKey} = ${cachedRate} (from Redis)`);
      return cachedRate;
    }

    this.logger.debug(`Cache MISS: ${cacheKey} - calculating and caching`);

    // Convert through USD as base currency
    const fromRate = this.exchangeRates[fromCurrency];
    const toRate = this.exchangeRates[toCurrency];

    // Calculate cross rate with spread
    const baseRate = toRate / fromRate;
    const rateWithSpread = baseRate * (1 + this.spreadPercentage);
    const finalRate = Math.round(rateWithSpread * 10000) / 10000; // Round to 4 decimals

    // Store in cache for 5 minutes
    await this.cacheManager.set(cacheKey, finalRate, CACHE_TTL.FX_RATES * 1000);

    return finalRate;
  }

  /**
   * Get all supported currencies
   */
  getSupportedCurrencies(): string[] {
    return Object.keys(this.exchangeRates);
  }

  /**
   * Get all exchange rates (for admin/debugging)
   */
  getAllRates(): Record<string, number> {
    return { ...this.exchangeRates };
  }

  /**
   * Simulate rate fluctuation (optional, for realistic behavior)
   * Adds small random variation to rates (+/- 0.5%)
   */
  private simulateRateFluctuation(rate: number): number {
    const fluctuation = (Math.random() - 0.5) * 0.01; // +/- 0.5%
    return rate * (1 + fluctuation);
  }
}
