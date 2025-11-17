import { Module } from '@nestjs/common';
import { MockServicesController } from './mock-services.controller';
import { FxMockService } from './fx-mock.service';
import { StripeMockService } from './stripe-mock.service';
import { AdyenMockService } from './adyen-mock.service';

@Module({
  controllers: [MockServicesController],
  providers: [
    FxMockService,
    StripeMockService,
    AdyenMockService,
  ],
  exports: [
    FxMockService,
    StripeMockService,
    AdyenMockService,
  ],
})
export class MockServicesModule {}
