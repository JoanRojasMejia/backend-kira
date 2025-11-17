import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PspStatus } from '../common/enums';

@Entity('psp_health')
export class PspHealth {
  @PrimaryColumn()
  psp: string;

  @Column({
    type: 'enum',
    enum: PspStatus,
    default: PspStatus.HEALTHY,
  })
  status: PspStatus;

  @Column({ type: 'timestamp', nullable: true })
  last_failure_at: Date | null;

  @Column({ type: 'int', default: 0 })
  fail_count: number;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
