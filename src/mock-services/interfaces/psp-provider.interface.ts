import {
  PspPaymentRequestDto,
  PspPaymentResponseDto,
} from '../dto/psp-payment.dto';

/**
 * Interface for PSP providers
 * All mock PSP services must implement this interface
 */
export interface IPspProvider {
  /**
   * Provider name (e.g., 'stripe', 'paypal', 'adyen')
   */
  getProviderName(): string;

  /**
   * Process a payment through this PSP
   */
  processPayment(request: PspPaymentRequestDto): Promise<PspPaymentResponseDto>;

  /**
   * Get payment status by transaction ID
   */
  getPaymentStatus(transactionId: string): Promise<PspPaymentResponseDto>;

  /**
   * Refund a payment
   */
  refundPayment(
    transactionId: string,
    amount?: number,
  ): Promise<PspPaymentResponseDto>;
}
