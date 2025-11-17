import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { TransactionStatus } from '../common/enums';
import { PaymentLink } from './payment-link.entity';

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  payment_link_id: string;

  @Column()
  psp: string;

  @Column({
    type: 'enum',
    enum: TransactionStatus,
    default: TransactionStatus.PENDING,
  })
  status: TransactionStatus;

  @Column('decimal', { precision: 10, scale: 2 })
  amount_usd: number;

  @Column('decimal', { precision: 10, scale: 2 })
  amount_mxn: number;

  @Column('decimal', { precision: 10, scale: 2 })
  fees_total: number;

  @Column({ type: 'text', nullable: true })
  payment_token: string;

  @Column({ nullable: true })
  psp_reference: string;

  @Column({ type: 'timestamp', nullable: true })
  processed_at: Date;

  @Column({ type: 'text', nullable: true })
  error_message: string;

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => PaymentLink, (paymentLink) => paymentLink.transactions)
  @JoinColumn({ name: 'payment_link_id' })
  payment_link: PaymentLink;
}
