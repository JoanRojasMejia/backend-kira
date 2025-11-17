import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { FeeRule } from './src/entities/fee-rule.entity';
import { PaymentLink } from './src/entities/payment-link.entity';
import { PspHealth } from './src/entities/psp-health.entity';
import { Transaction } from './src/entities/transaction.entity';
import { WebhookEvent } from './src/entities/webhook-event.entity';

config({ path: '.env' });

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432', 10),
  username: process.env.DATABASE_USERNAME || 'kira_user',
  password: process.env.DATABASE_PASSWORD || 'password',
  database: process.env.DATABASE_NAME || 'kira_payments',
  entities: [PaymentLink, Transaction, FeeRule, PspHealth, WebhookEvent],
  migrations: ['src/migrations/*.ts'],
  migrationsTableName: 'migrations',
  logging: process.env.NODE_ENV === 'development',
});
