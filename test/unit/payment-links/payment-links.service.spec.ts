import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PaymentLinksService } from '../../../src/payment-links/payment-links.service';
import { PaymentLink } from '../../../src/entities/payment-link.entity';
import { Transaction } from '../../../src/entities/transaction.entity';
import { CreatePaymentLinkDto } from '../../../src/payment-links/dto/create-payment-link.dto';
import { PaymentStatus } from '../../../src/common/enums';
import { FeeCalculatorService } from '../../../src/fee-calculator/fee-calculator.service';
import { FxMockService } from '../../../src/mock-services/fx-mock.service';
import { StripeMockService } from '../../../src/mock-services/stripe-mock.service';
import { AdyenMockService } from '../../../src/mock-services/adyen-mock.service';

describe('PaymentLinksService', () => {
  let service: PaymentLinksService;
  let paymentLinkRepository: any;
  let transactionRepository: any;

  const mockPaymentLink: PaymentLink = {
    id: 'test-id-123',
    merchant_id: 'merchant-456',
    amount_usd: 1000,
    currency_from: 'USD',
    currency_to: 'MXN',
    description: 'Test payment',
    status: PaymentStatus.PENDING,
    expires_at: new Date('2025-12-31'),
    created_at: new Date(),
    updated_at: new Date(),
    transactions: [],
  };

  const mockPaymentLinkRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    delete: jest.fn(),
    remove: jest.fn(),
  };

  const mockTransactionRepository = {
    find: jest.fn(),
  };

  // Mock all other services - simplified mocks
  const mockFeeCalculatorService = {
    calculateFee: jest.fn(),
  };
  const mockFxMockService = {
    convertCurrency: jest.fn(),
  };
  const mockStripeMockService = {
    processPayment: jest.fn(),
  };
  const mockAdyenMockService = {
    processPayment: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentLinksService,
        {
          provide: getRepositoryToken(PaymentLink),
          useValue: mockPaymentLinkRepository,
        },
        {
          provide: getRepositoryToken(Transaction),
          useValue: mockTransactionRepository,
        },
        {
          provide: FeeCalculatorService,
          useValue: mockFeeCalculatorService,
        },
        {
          provide: FxMockService,
          useValue: mockFxMockService,
        },
        {
          provide: StripeMockService,
          useValue: mockStripeMockService,
        },
        {
          provide: AdyenMockService,
          useValue: mockAdyenMockService,
        },
      ],
    }).compile();

    service = module.get<PaymentLinksService>(PaymentLinksService);
    paymentLinkRepository = module.get(getRepositoryToken(PaymentLink));
    transactionRepository = module.get(getRepositoryToken(Transaction));

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a payment link successfully', async () => {
      const createDto: CreatePaymentLinkDto = {
        merchant_id: 'merchant-456',
        amount_usd: 1000,
        currency_from: 'USD',
        currency_to: 'MXN',
        description: 'Test payment',
        expires_at: new Date('2025-12-31'),
      };

      mockPaymentLinkRepository.create.mockReturnValue(mockPaymentLink);
      mockPaymentLinkRepository.save.mockResolvedValue(mockPaymentLink);

      const result = await service.create(createDto);

      expect(result).toEqual(mockPaymentLink);
      expect(mockPaymentLinkRepository.create).toHaveBeenCalled();
      expect(mockPaymentLinkRepository.save).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return all payment links', async () => {
      mockPaymentLinkRepository.find.mockResolvedValue([mockPaymentLink]);

      const result = await service.findAll();

      expect(result).toEqual([mockPaymentLink]);
      expect(mockPaymentLinkRepository.find).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a payment link by id', async () => {
      mockPaymentLinkRepository.findOne.mockResolvedValue(mockPaymentLink);

      const result = await service.findOne('test-id-123');

      expect(result).toEqual(mockPaymentLink);
    });

    it('should throw NotFoundException when not found', async () => {
      mockPaymentLinkRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findByMerchant', () => {
    it('should return payment links by merchant id', async () => {
      mockPaymentLinkRepository.find.mockResolvedValue([mockPaymentLink]);

      const result = await service.findByMerchant('merchant-456');

      expect(result).toEqual([mockPaymentLink]);
    });
  });

  describe('remove', () => {
    it('should delete a payment link', async () => {
      mockPaymentLinkRepository.findOne.mockResolvedValue(mockPaymentLink);
      mockPaymentLinkRepository.remove.mockResolvedValue(mockPaymentLink);

      await service.remove('test-id-123');

      expect(mockPaymentLinkRepository.remove).toHaveBeenCalledWith(
        mockPaymentLink,
      );
    });
  });
});
