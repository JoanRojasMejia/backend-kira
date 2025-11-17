import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { CircuitBreakerService } from '../../../src/psp-orchestration/circuit-breaker.service';
import { PspHealth } from '../../../src/entities/psp-health.entity';
import { PspStatus } from '../../../src/common/enums';

describe('CircuitBreakerService', () => {
  let service: CircuitBreakerService;
  let repository: any;
  let cacheManager: any;

  const mockHealthyPsp: PspHealth = {
    id: 'health-1',
    psp: 'stripe',
    status: PspStatus.HEALTHY,
    fail_count: 0,
    last_failure_at: null,
    created_at: new Date(),
    updated_at: new Date(),
  };

  const mockDegradedPsp: PspHealth = {
    id: 'health-2',
    psp: 'paypal',
    status: PspStatus.DEGRADED,
    fail_count: 3,
    last_failure_at: new Date(Date.now() - 60000),
    created_at: new Date(),
    updated_at: new Date(),
  };

  const mockRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
  };

  const mockCacheManager = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CircuitBreakerService,
        {
          provide: getRepositoryToken(PspHealth),
          useValue: mockRepository,
        },
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
      ],
    }).compile();

    service = module.get<CircuitBreakerService>(CircuitBreakerService);
    repository = module.get(getRepositoryToken(PspHealth));
    cacheManager = module.get(CACHE_MANAGER);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('isPspAvailable', () => {
    it('should return true for HEALTHY PSP', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockRepository.findOne.mockResolvedValue(mockHealthyPsp);
      mockCacheManager.set.mockResolvedValue(undefined);

      const result = await service.isPspAvailable('stripe');

      expect(result).toBe(true);
    });

    it('should handle cached PSP health', async () => {
      mockCacheManager.get.mockResolvedValue(mockHealthyPsp);

      const result = await service.isPspAvailable('stripe');

      expect(result).toBe(true);
      expect(mockRepository.findOne).not.toHaveBeenCalled();
    });
  });

  describe('getAvailablePsps', () => {
    it('should return available PSPs', async () => {
      mockRepository.find.mockResolvedValue([mockHealthyPsp]);
      mockCacheManager.get.mockResolvedValue(null);
      mockRepository.findOne.mockResolvedValue(mockHealthyPsp);
      mockCacheManager.set.mockResolvedValue(undefined);

      const result = await service.getAvailablePsps();

      expect(result).toContain('stripe');
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('recordSuccess', () => {
    it('should reset failure count and mark as HEALTHY', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockRepository.findOne.mockResolvedValue(mockDegradedPsp);
      mockRepository.save.mockResolvedValue({
        ...mockDegradedPsp,
        status: PspStatus.HEALTHY,
        fail_count: 0,
        last_failure_at: null,
      });
      mockCacheManager.set.mockResolvedValue(undefined);
      mockCacheManager.del.mockResolvedValue(undefined);

      await service.recordSuccess('paypal');

      expect(mockRepository.save).toHaveBeenCalled();
      expect(mockCacheManager.del).toHaveBeenCalled();
    });
  });

  describe('recordFailure', () => {
    it('should increment failure count', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockRepository.findOne.mockResolvedValue(mockHealthyPsp);
      mockRepository.save.mockResolvedValue({
        ...mockHealthyPsp,
        fail_count: 1,
      });
      mockCacheManager.set.mockResolvedValue(undefined);
      mockCacheManager.del.mockResolvedValue(undefined);

      await service.recordFailure('stripe', 'Payment declined');

      expect(mockRepository.save).toHaveBeenCalled();
      expect(mockCacheManager.del).toHaveBeenCalled();
    });
  });

  describe('getAllPspHealth', () => {
    it('should return all PSP health records', async () => {
      mockRepository.find.mockResolvedValue([mockHealthyPsp, mockDegradedPsp]);

      const result = await service.getAllPspHealth();

      expect(result).toHaveLength(2);
    });
  });

  describe('resetPspHealth', () => {
    it('should manually reset PSP to HEALTHY', async () => {
      mockCacheManager.get.mockResolvedValue(null);
      mockRepository.findOne.mockResolvedValue(mockDegradedPsp);
      mockRepository.save.mockResolvedValue({
        ...mockDegradedPsp,
        status: PspStatus.HEALTHY,
        fail_count: 0,
        last_failure_at: null,
      });
      mockCacheManager.set.mockResolvedValue(undefined);
      mockCacheManager.del.mockResolvedValue(undefined);

      const result = await service.resetPspHealth('paypal');

      expect(result.status).toBe(PspStatus.HEALTHY);
      expect(result.fail_count).toBe(0);
    });
  });
});
