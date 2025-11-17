import {
  Injectable,
  Logger,
  NotFoundException,
  // BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WebhookEvent } from '../entities/webhook-event.entity';
import { WebhookEventType, WebhookStatus } from '../common/enums';
import { CreateWebhookDto } from './dto/create-webhook.dto';
import { WebhookDeliveryDto } from './dto/webhook-delivery.dto';

/**
 * Webhooks Service
 * Manages webhook events, delivery simulation, and retry logic
 */
@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  // Webhook configuration
  private readonly MAX_RETRY_ATTEMPTS = 5;
  private readonly RETRY_DELAYS_MS = [
    1000, // 1 second
    5000, // 5 seconds
    30000, // 30 seconds
    300000, // 5 minutes
    3600000, // 1 hour
  ];

  constructor(
    @InjectRepository(WebhookEvent)
    private readonly webhookEventRepository: Repository<WebhookEvent>,
  ) {}

  /**
   * Create a new webhook event
   */
  async createWebhook(
    createWebhookDto: CreateWebhookDto,
  ): Promise<WebhookEvent> {
    const webhook = this.webhookEventRepository.create({
      payment_link_id: createWebhookDto.payment_link_id,
      event_type: createWebhookDto.event_type,
      payload: createWebhookDto.payload,
      status: WebhookStatus.PENDING,
      attempts: 0,
    });

    const savedWebhook = await this.webhookEventRepository.save(webhook);

    this.logger.log(
      `Created webhook event ${savedWebhook.id} for payment_link ${createWebhookDto.payment_link_id}`,
    );

    return savedWebhook;
  }

  /**
   * Simulate webhook delivery to a target URL
   */
  async simulateDelivery(
    webhookId: string,
    targetUrl: string,
  ): Promise<WebhookDeliveryDto> {
    const startTime = Date.now();

    const webhook = await this.webhookEventRepository.findOne({
      where: { id: webhookId },
    });

    if (!webhook) {
      throw new NotFoundException(`Webhook ${webhookId} not found`);
    }

    this.logger.log(
      `Simulating webhook delivery for ${webhookId} to ${targetUrl}`,
    );

    // Increment attempt count
    webhook.attempts += 1;

    try {
      // Simulate HTTP request delay (100-500ms)
      await this.simulateDelay(100, 500);

      // Simulate success/failure (90% success rate)
      const isSuccess = Math.random() < 0.9;

      if (isSuccess) {
        // Success scenario
        webhook.status = WebhookStatus.SENT;
        await this.webhookEventRepository.save(webhook);

        const deliveryDto: WebhookDeliveryDto = {
          webhook_id: webhookId,
          status: WebhookStatus.SENT,
          target_url: targetUrl,
          http_status: 200,
          response_body: JSON.stringify({ received: true }),
          attempts: webhook.attempts,
          delivery_time_ms: Date.now() - startTime,
        };

        this.logger.log(`Webhook ${webhookId} delivered successfully`);

        return deliveryDto;
      } else {
        // Failure scenario
        throw new Error('Target endpoint returned 500 Internal Server Error');
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      this.logger.error(
        `Webhook ${webhookId} delivery failed: ${errorMessage}`,
      );

      // Determine if we should retry
      if (webhook.attempts >= this.MAX_RETRY_ATTEMPTS) {
        webhook.status = WebhookStatus.MAX_RETRIES_REACHED;
        webhook.next_retry_at = null;

        await this.webhookEventRepository.save(webhook);

        return {
          webhook_id: webhookId,
          status: WebhookStatus.MAX_RETRIES_REACHED,
          target_url: targetUrl,
          attempts: webhook.attempts,
          delivery_time_ms: Date.now() - startTime,
          error_message: `Max retries reached. Last error: ${errorMessage}`,
        };
      } else {
        // Schedule retry
        const retryDelay =
          this.RETRY_DELAYS_MS[
            Math.min(webhook.attempts - 1, this.RETRY_DELAYS_MS.length - 1)
          ];
        const nextRetryAt = new Date(Date.now() + retryDelay);

        webhook.status = WebhookStatus.FAILED;
        webhook.next_retry_at = nextRetryAt;

        await this.webhookEventRepository.save(webhook);

        return {
          webhook_id: webhookId,
          status: WebhookStatus.FAILED,
          target_url: targetUrl,
          attempts: webhook.attempts,
          delivery_time_ms: Date.now() - startTime,
          error_message: errorMessage,
          next_retry_at: nextRetryAt,
        };
      }
    }
  }

  /**
   * Get webhook event by ID
   */
  async getWebhook(id: string): Promise<WebhookEvent> {
    const webhook = await this.webhookEventRepository.findOne({
      where: { id },
      relations: ['payment_link'],
    });

    if (!webhook) {
      throw new NotFoundException(`Webhook ${id} not found`);
    }

    return webhook;
  }

  /**
   * Get all webhooks for a payment link
   */
  async getWebhooksByPaymentLink(
    paymentLinkId: string,
  ): Promise<WebhookEvent[]> {
    return await this.webhookEventRepository.find({
      where: { payment_link_id: paymentLinkId },
      order: { created_at: 'DESC' },
    });
  }

  /**
   * Get all pending webhooks ready for retry
   */
  async getPendingRetries(): Promise<WebhookEvent[]> {
    const now = new Date();

    return await this.webhookEventRepository
      .createQueryBuilder('webhook')
      .where('webhook.status = :status', { status: WebhookStatus.FAILED })
      .andWhere('webhook.next_retry_at <= :now', { now })
      .andWhere('webhook.attempts < :maxAttempts', {
        maxAttempts: this.MAX_RETRY_ATTEMPTS,
      })
      .getMany();
  }

  /**
   * Emit a webhook event for a payment link
   * Helper method to create and optionally send webhook
   */
  async emitWebhookEvent(
    paymentLinkId: string,
    eventType: WebhookEventType,
    payload: Record<string, any>,
  ): Promise<WebhookEvent> {
    const webhook = await this.createWebhook({
      payment_link_id: paymentLinkId,
      event_type: eventType,
      payload,
    });

    this.logger.log(
      `Emitted webhook event ${eventType} for payment_link ${paymentLinkId}`,
    );

    return webhook;
  }

  /**
   * Get webhook statistics
   */
  async getWebhookStats(): Promise<{
    total: number;
    pending: number;
    sent: number;
    failed: number;
    max_retries_reached: number;
  }> {
    const [total, pending, sent, failed, max_retries_reached] =
      await Promise.all([
        this.webhookEventRepository.count(),
        this.webhookEventRepository.count({
          where: { status: WebhookStatus.PENDING },
        }),
        this.webhookEventRepository.count({
          where: { status: WebhookStatus.SENT },
        }),
        this.webhookEventRepository.count({
          where: { status: WebhookStatus.FAILED },
        }),
        this.webhookEventRepository.count({
          where: { status: WebhookStatus.MAX_RETRIES_REACHED },
        }),
      ]);

    return {
      total,
      pending,
      sent,
      failed,
      max_retries_reached,
    };
  }

  /**
   * Simulate API delay
   */
  private async simulateDelay(minMs: number, maxMs: number): Promise<void> {
    const delay = minMs + Math.random() * (maxMs - minMs);
    return new Promise((resolve) => setTimeout(resolve, delay));
  }
}
