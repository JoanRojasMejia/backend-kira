import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { BadRequestException } from '@nestjs/common';
import { FxMockService } from '../../../src/mock-services/fx-mock.service';
import { FxConversionRequestDto } from '../../../src/mock-services/dto/fx-conversion.dto';

describe('FxMockService', () => {
  let service: FxMockService;
  let cacheManager: any;

  const mockCacheManager = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FxMockService,
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
      ],
    }).compile();

    service = module.get<FxMockService>(FxMockService);
    cacheManager = module.get(CACHE_MANAGER);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('convertCurrency', () => {
    it('should convert USD to MXN correctly', async () => {
      const request: FxConversionRequestDto = {
        from_currency: 'USD',
        to_currency: 'MXN',
        amount: 1000,
      };

      mockCacheManager.get.mockResolvedValue(null);
      mockCacheManager.set.mockResolvedValue(undefined);

      const result = await service.convertCurrency(request);

      expect(result.from_currency).toBe('USD');
      expect(result.to_currency).toBe('MXN');
      expect(result.amount).toBe(1000);
      expect(result.converted_amount).toBeGreaterThan(0);
      expect(result.exchange_rate).toBeGreaterThan(0);
    });

    it('should throw BadRequestException for unsupported currency', async () => {
      const request: FxConversionRequestDto = {
        from_currency: 'XXX',
        to_currency: 'MXN',
        amount: 1000,
      };

      await expect(service.convertCurrency(request)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should use cached rate when available', async () => {
      const request: FxConversionRequestDto = {
        from_currency: 'USD',
        to_currency: 'MXN',
        amount: 1000,
      };

      const cachedRate = 17.5;
      mockCacheManager.get.mockResolvedValue(cachedRate);

      const result = await service.convertCurrency(request);

      expect(result.exchange_rate).toBe(cachedRate);
    });
  });

  describe('getExchangeRate', () => {
    it('should return exchange rate', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockCacheManager.set.mockResolvedValue(undefined);

      const rate = await service.getExchangeRate('USD', 'MXN');

      expect(rate).toBeGreaterThan(0);
      expect(typeof rate).toBe('number');
    });

    it('should use cached rate if available', async () => {
      const cachedRate = 17.5;
      mockCacheManager.get.mockResolvedValue(cachedRate);

      const rate = await service.getExchangeRate('USD', 'MXN');

      expect(rate).toBe(cachedRate);
    });
  });

  describe('getSupportedCurrencies', () => {
    it('should return list of supported currencies', () => {
      const currencies = service.getSupportedCurrencies();

      expect(Array.isArray(currencies)).toBe(true);
      expect(currencies).toContain('USD');
      expect(currencies).toContain('MXN');
      expect(currencies.length).toBeGreaterThan(0);
    });
  });

  describe('getAllRates', () => {
    it('should return all exchange rates', () => {
      const rates = service.getAllRates();

      expect(rates).toHaveProperty('USD');
      expect(rates).toHaveProperty('MXN');
      expect(typeof rates).toBe('object');
    });
  });
});
