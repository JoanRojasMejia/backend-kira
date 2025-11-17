import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { WebhookEventType, WebhookStatus } from '../common/enums';
import { PaymentLink } from './payment-link.entity';

@Entity('webhook_events')
export class WebhookEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  payment_link_id: string;

  @Column({
    type: 'enum',
    enum: WebhookEventType,
  })
  event_type: WebhookEventType;

  @Column({ type: 'json' })
  payload: any;

  @Column({
    type: 'enum',
    enum: WebhookStatus,
    default: WebhookStatus.PENDING,
  })
  status: WebhookStatus;

  @Column({ type: 'int', default: 0 })
  attempts: number;

  @Column({ type: 'timestamp', nullable: true })
  next_retry_at: Date | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @ManyToOne(() => PaymentLink, (paymentLink) => paymentLink.webhook_events)
  @JoinColumn({ name: 'payment_link_id' })
  payment_link: PaymentLink;
}
