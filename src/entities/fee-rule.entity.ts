import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { FeeApplicationType, FeeType } from '../common/enums';

@Entity('fee_rules')
export class FeeRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: FeeType,
  })
  type: FeeType;

  @Column('decimal', { precision: 10, scale: 4 })
  value: number;

  @Column({
    type: 'enum',
    enum: FeeApplicationType,
    default: FeeApplicationType.ALWAYS,
  })
  application_type: FeeApplicationType;

  @Column({ type: 'int', nullable: true })
  applies_from_tx: number | null;

  @Column({ type: 'int', nullable: true })
  applies_to_tx: number | null;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  applies_from_amount: number | null;

  @Column('decimal', { precision: 10, scale: 2, nullable: true })
  applies_to_amount: number | null;

  @Column({ type: 'int', default: 0 })
  priority: number;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
