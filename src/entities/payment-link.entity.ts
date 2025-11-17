import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { PaymentStatus } from '../common/enums';
import { Transaction } from './transaction.entity';
import { WebhookEvent } from './webhook-event.entity';

@Entity('payment_links')
export class PaymentLink {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  merchant_id: string;

  @Column('decimal', { precision: 10, scale: 2 })
  amount_usd: number;

  @Column({ length: 3 })
  currency_from: string;

  @Column({ length: 3 })
  currency_to: string;

  @Column({
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.PENDING,
  })
  status: PaymentStatus;

  @Column({ type: 'timestamp', nullable: true })
  expires_at: Date | null;

  @Column({ type: 'text', nullable: true })
  description: string;

  // @Column({ nullable: true })
  // v: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => Transaction, (transaction) => transaction.payment_link)
  transactions: Transaction[];

  @OneToMany(() => WebhookEvent, (webhook) => webhook.payment_link)
  webhook_events: WebhookEvent[];
}
