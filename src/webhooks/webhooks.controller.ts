import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { WebhooksService } from './webhooks.service';
import { CreateWebhookDto } from './dto/create-webhook.dto';
import { SimulateWebhookDto } from './dto/simulate-webhook.dto';
import { WebhookDeliveryDto } from './dto/webhook-delivery.dto';
import { WebhookEvent } from '../entities/webhook-event.entity';

@ApiTags('webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new webhook event',
    description:
      'Creates a webhook event for a payment link. The webhook will be in PENDING status until delivered.',
  })
  @ApiResponse({
    status: 201,
    description: 'Webhook event created successfully',
    type: WebhookEvent,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input data',
  })
  async createWebhook(
    @Body() createWebhookDto: CreateWebhookDto,
  ): Promise<WebhookEvent> {
    return await this.webhooksService.createWebhook(createWebhookDto);
  }

  @Post('simulate')
  @ApiOperation({
    summary: 'Simulate webhook delivery',
    description:
      'Simulates sending a webhook to a target URL. Useful for testing webhook integrations.',
  })
  @ApiResponse({
    status: 200,
    description: 'Webhook delivery simulated',
    type: WebhookDeliveryDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Webhook not found',
  })
  async simulateWebhook(
    @Body() simulateWebhookDto: SimulateWebhookDto,
  ): Promise<WebhookDeliveryDto> {
    return await this.webhooksService.simulateDelivery(
      simulateWebhookDto.webhook_id,
      simulateWebhookDto.target_url,
    );
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get webhook event by ID',
    description: 'Retrieves a specific webhook event with its details',
  })
  @ApiParam({
    name: 'id',
    description: 'Webhook event ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'Webhook event found',
    type: WebhookEvent,
  })
  @ApiResponse({
    status: 404,
    description: 'Webhook not found',
  })
  async getWebhook(@Param('id') id: string): Promise<WebhookEvent> {
    return await this.webhooksService.getWebhook(id);
  }

  @Get('payment-link/:paymentLinkId')
  @ApiOperation({
    summary: 'Get all webhooks for a payment link',
    description:
      'Retrieves all webhook events associated with a specific payment link',
  })
  @ApiParam({
    name: 'paymentLinkId',
    description: 'Payment Link ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: 200,
    description: 'List of webhook events',
    type: [WebhookEvent],
  })
  async getWebhooksByPaymentLink(
    @Param('paymentLinkId') paymentLinkId: string,
  ): Promise<WebhookEvent[]> {
    return await this.webhooksService.getWebhooksByPaymentLink(paymentLinkId);
  }

  @Get('admin/pending-retries')
  @ApiOperation({
    summary: 'Get webhooks pending retry',
    description:
      'Returns all webhooks that are ready to be retried (admin endpoint)',
  })
  @ApiResponse({
    status: 200,
    description: 'List of webhooks pending retry',
    type: [WebhookEvent],
  })
  async getPendingRetries(): Promise<WebhookEvent[]> {
    return await this.webhooksService.getPendingRetries();
  }

  @Get('admin/stats')
  @ApiOperation({
    summary: 'Get webhook statistics',
    description:
      'Returns statistics about webhooks (total, pending, sent, failed, etc.)',
  })
  @ApiResponse({
    status: 200,
    description: 'Webhook statistics',
  })
  async getWebhookStats(): Promise<{
    total: number;
    pending: number;
    sent: number;
    failed: number;
    max_retries_reached: number;
  }> {
    return await this.webhooksService.getWebhookStats();
  }
}
