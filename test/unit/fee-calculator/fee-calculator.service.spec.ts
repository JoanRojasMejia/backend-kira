import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FeeCalculatorService } from '../../../src/fee-calculator/fee-calculator.service';
import { FeeRule } from '../../../src/entities/fee-rule.entity';
import { CalculateFeeDto } from '../../../src/fee-calculator/dto/calculate-fee.dto';
import { FeeType, FeeApplicationType } from '../../../src/common/enums';

describe('FeeCalculatorService', () => {
  let service: FeeCalculatorService;
  let repository: any;

  const mockFeeRules: FeeRule[] = [
    {
      id: 'rule-1',
      type: FeeType.FIXED,
      value: 5.0,
      application_type: FeeApplicationType.ALWAYS,
      applies_from_tx: null,
      applies_to_tx: null,
      applies_from_amount: null,
      applies_to_amount: null,
      priority: 0,
      is_active: true,
      description: 'Fixed processing fee',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: 'rule-2',
      type: FeeType.PERCENTAGE,
      value: 2.5,
      application_type: FeeApplicationType.AMOUNT_RANGE,
      applies_from_tx: null,
      applies_to_tx: null,
      applies_from_amount: 1000,
      applies_to_amount: 10000,
      priority: 1,
      is_active: true,
      description: '2.5% for amounts $1k-$10k',
      created_at: new Date(),
      updated_at: new Date(),
    },
  ];

  const mockRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeeCalculatorService,
        {
          provide: getRepositoryToken(FeeRule),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<FeeCalculatorService>(FeeCalculatorService);
    repository = module.get(getRepositoryToken(FeeRule));

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('calculateFee', () => {
    it('should calculate fees for transaction in amount range', async () => {
      const dto: CalculateFeeDto = {
        amount: 5000,
        transaction_number: 1,
      };

      mockRepository.find.mockResolvedValue(mockFeeRules);

      const result = await service.calculateFee(dto);

      expect(result.original_amount).toBe(5000);
      expect(result.applied_rules.length).toBeGreaterThan(0);
      expect(result.total_fee).toBeGreaterThan(0);
      expect(result.final_amount).toBe(result.original_amount + result.total_fee);
    });

    it('should calculate zero fees when no rules are active', async () => {
      const dto: CalculateFeeDto = {
        amount: 1000,
        transaction_number: 1,
      };

      mockRepository.find.mockResolvedValue([]);

      const result = await service.calculateFee(dto);

      expect(result.total_fee).toBe(0);
      expect(result.applied_rules).toHaveLength(0);
      expect(result.final_amount).toBe(1000);
    });

    it('should handle transaction number rules correctly', async () => {
      const transactionNumberRule: FeeRule = {
        id: 'rule-4',
        type: FeeType.PERCENTAGE,
        value: 0.5,
        application_type: FeeApplicationType.TRANSACTION_NUMBER,
        applies_from_tx: 1,
        applies_to_tx: 10,
        applies_from_amount: null,
        applies_to_amount: null,
        priority: 0,
        is_active: true,
        description: 'Promo for first 10 transactions',
        created_at: new Date(),
        updated_at: new Date(),
      };

      const dto: CalculateFeeDto = {
        amount: 1000,
        transaction_number: 5,
      };

      mockRepository.find.mockResolvedValue([transactionNumberRule]);

      const result = await service.calculateFee(dto);

      expect(result.applied_rules).toHaveLength(1);
      expect(result.total_fee).toBeGreaterThan(0);
    });
  });

  describe('getAllActiveRules', () => {
    it('should return only active fee rules', async () => {
      mockRepository.find.mockResolvedValue(mockFeeRules);

      const result = await service.getAllActiveRules();

      expect(result).toEqual(mockFeeRules);
      expect(mockRepository.find).toHaveBeenCalled();
    });
  });

  describe('getFeeRuleById', () => {
    it('should return a fee rule by id', async () => {
      mockRepository.findOne.mockResolvedValue(mockFeeRules[0]);

      const result = await service.getFeeRuleById('rule-1');

      expect(result).toEqual(mockFeeRules[0]);
    });

    it('should return null when rule not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await service.getFeeRuleById('non-existent');

      expect(result).toBeNull();
    });
  });
});
