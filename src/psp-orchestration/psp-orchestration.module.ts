import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PspOrchestrationService } from './psp-orchestration.service';
import { PspOrchestrationController } from './psp-orchestration.controller';
import { CircuitBreakerService } from './circuit-breaker.service';
import { Transaction } from '../entities/transaction.entity';
import { PspHealth } from '../entities/psp-health.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction, PspHealth])],
  controllers: [PspOrchestrationController],
  providers: [PspOrchestrationService, CircuitBreakerService],
  exports: [PspOrchestrationService, CircuitBreakerService],
})
export class PspOrchestrationModule {}
