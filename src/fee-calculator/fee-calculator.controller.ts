import { Controller, Post, Body, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { FeeCalculatorService } from './fee-calculator.service';
import { CalculateFeeDto } from './dto/calculate-fee.dto';
import { FeeCalculationResultDto } from './dto/fee-calculation-result.dto';
import { FeeRule } from '../entities/fee-rule.entity';

@ApiTags('fees')
@Controller('fee-calculator')
export class FeeCalculatorController {
  constructor(private readonly feeCalculatorService: FeeCalculatorService) {}

  @Post('calculate')
  @ApiOperation({
    summary: 'Calculate fees for a transaction',
    description:
      'Calculates applicable fees based on transaction amount, number, and fee rules. Supports FIXED, PERCENTAGE, and FX_SPREAD fee types.',
  })
  @ApiResponse({
    status: 200,
    description: 'Fee calculation completed successfully',
    type: FeeCalculationResultDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input data',
  })
  async calculateFee(
    @Body() calculateFeeDto: CalculateFeeDto,
  ): Promise<FeeCalculationResultDto> {
    return await this.feeCalculatorService.calculateFee(calculateFeeDto);
  }

  @Get('rules')
  @ApiOperation({
    summary: 'Get all active fee rules',
    description: 'Returns all currently active fee rules in the system',
  })
  @ApiResponse({
    status: 200,
    description: 'List of active fee rules',
    type: [FeeRule],
  })
  async getActiveRules(): Promise<FeeRule[]> {
    return await this.feeCalculatorService.getAllActiveRules();
  }
}
