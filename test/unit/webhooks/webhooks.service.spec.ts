import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { WebhooksService } from '../../../src/webhooks/webhooks.service';
import { WebhookEvent } from '../../../src/entities/webhook-event.entity';
import { WebhookEventType, WebhookStatus } from '../../../src/common/enums';

describe('WebhooksService', () => {
  let service: WebhooksService;
  let repository: any;

  const mockWebhookEvent = {
    id: 'webhook-1',
    event_type: WebhookEventType.PAYMENT_COMPLETED,
    payment_link_id: 'link-123',
    payload: { test: 'data' },
    target_url: 'https://example.com/webhook',
    status: WebhookStatus.PENDING,
    attempts: 0,
    last_attempt_at: null,
    next_retry_at: null,
    created_at: new Date(),
    updated_at: new Date(),
  };

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhooksService,
        {
          provide: getRepositoryToken(WebhookEvent),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<WebhooksService>(WebhooksService);
    repository = module.get(getRepositoryToken(WebhookEvent));

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createWebhook', () => {
    it('should create a webhook event', async () => {
      const createDto = {
        event_type: WebhookEventType.PAYMENT_COMPLETED,
        payment_link_id: 'link-123',
        payload: { test: 'data' },
        target_url: 'https://example.com/webhook',
      };

      mockRepository.create.mockReturnValue(mockWebhookEvent);
      mockRepository.save.mockResolvedValue(mockWebhookEvent);

      const result = await service.createWebhook(createDto);

      expect(result).toEqual(mockWebhookEvent);
      expect(mockRepository.create).toHaveBeenCalled();
      expect(mockRepository.save).toHaveBeenCalled();
    });
  });

  describe('getWebhook', () => {
    it('should return a webhook by id', async () => {
      mockRepository.findOne.mockResolvedValue(mockWebhookEvent);

      const result = await service.getWebhook('webhook-1');

      expect(result).toEqual(mockWebhookEvent);
    });
  });

  describe('getWebhooksByPaymentLink', () => {
    it('should return webhooks for a payment link', async () => {
      mockRepository.find.mockResolvedValue([mockWebhookEvent]);

      const result = await service.getWebhooksByPaymentLink('link-123');

      expect(result).toEqual([mockWebhookEvent]);
    });
  });

  describe('getWebhookStats', () => {
    it('should return webhook statistics', async () => {
      mockRepository.count.mockResolvedValue(10);

      const result = await service.getWebhookStats();

      expect(result).toHaveProperty('total');
      expect(result).toHaveProperty('pending');
      expect(result).toHaveProperty('sent');
      expect(result).toHaveProperty('failed');
      expect(typeof result.total).toBe('number');
    });
  });
});
