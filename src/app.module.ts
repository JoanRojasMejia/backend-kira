import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@nestjs/cache-manager';
import { PaymentLinksModule } from './payment-links/payment-links.module';
import { FeeCalculatorModule } from './fee-calculator/fee-calculator.module';
import { PspOrchestrationModule } from './psp-orchestration/psp-orchestration.module';
import { MockServicesModule } from './mock-services/mock-services.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { HealthModule } from './health/health.module';
import databaseConfig from './config/database.config';
import { redisConfig } from './config/redis.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig],
    }),
    TypeOrmModule.forRootAsync({
      useFactory: databaseConfig,
    }),
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: redisConfig,
    }),
    PaymentLinksModule,
    FeeCalculatorModule,
    PspOrchestrationModule,
    MockServicesModule,
    WebhooksModule,
    HealthModule,
  ],
})
export class AppModule {}
