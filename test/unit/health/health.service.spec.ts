import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { HealthService } from '../../../src/health/health.service';
import { PaymentLink } from '../../../src/entities/payment-link.entity';

describe('HealthService', () => {
  let service: HealthService;
  let repository: any;

  const mockRepository = {
    query: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HealthService,
        {
          provide: getRepositoryToken(PaymentLink),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<HealthService>(HealthService);
    repository = module.get(getRepositoryToken(PaymentLink));

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getHealthStatus', () => {
    it('should return health status', async () => {
      mockRepository.query.mockResolvedValue([{ result: 1 }]);

      const result = await service.getHealthStatus();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('services');
      expect(result).toHaveProperty('timestamp');
    });
  });

  describe('checkDatabase', () => {
    it('should check database connectivity', async () => {
      mockRepository.query.mockResolvedValue([{ result: 1 }]);

      const result = await service.checkDatabase();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('name');
      expect(result.name).toBe('database');
    });

    it('should handle database errors', async () => {
      mockRepository.query.mockRejectedValue(new Error('Connection failed'));

      const result = await service.checkDatabase();

      expect(result.status).toBe('down');
      expect(result).toHaveProperty('error');
    });
  });

  describe('isAlive', () => {
    it('should return alive status', async () => {
      const result = await service.isAlive();

      expect(result).toHaveProperty('status');
      expect(typeof result.status).toBe('string');
    });
  });

  describe('isReady', () => {
    it('should return ready status', async () => {
      mockRepository.query.mockResolvedValue([{ result: 1 }]);

      const result = await service.isReady();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('ready');
      expect(typeof result.ready).toBe('boolean');
    });
  });
});
