import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentLinksService } from './payment-links.service';
import { PaymentLinksController } from './payment-links.controller';
import { PaymentLink } from '../entities/payment-link.entity';
import { Transaction } from '../entities/transaction.entity';
import { FeeCalculatorModule } from '../fee-calculator/fee-calculator.module';
import { PspOrchestrationModule } from '../psp-orchestration/psp-orchestration.module';
import { MockServicesModule } from '../mock-services/mock-services.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PaymentLink, Transaction]),
    FeeCalculatorModule,
    PspOrchestrationModule,
    MockServicesModule,
  ],
  controllers: [PaymentLinksController],
  providers: [PaymentLinksService],
  exports: [PaymentLinksService],
})
export class PaymentLinksModule {}
