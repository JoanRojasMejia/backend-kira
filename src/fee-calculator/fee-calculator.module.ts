import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FeeCalculatorService } from './fee-calculator.service';
import { FeeCalculatorController } from './fee-calculator.controller';
import { FeeRule } from '../entities/fee-rule.entity';

@Module({
  imports: [TypeOrmModule.forFeature([FeeRule])],
  controllers: [FeeCalculatorController],
  providers: [FeeCalculatorService],
  exports: [FeeCalculatorService],
})
export class FeeCalculatorModule {}
