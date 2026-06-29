import { Module } from '@nestjs/common';
import { IntelligenceService } from './intelligence.service';
import { IntelligenceController } from './intelligence.controller';
import { CorrelationListeners } from './listeners/correlation.listeners';

@Module({
  controllers: [IntelligenceController],
  providers: [IntelligenceService, CorrelationListeners],
  exports: [IntelligenceService],
})
export class IntelligenceModule {}
