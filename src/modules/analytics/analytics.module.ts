import { Module } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';
import { PeriodClosedListener } from './listeners/period-closed.listener';

@Module({
  controllers: [AnalyticsController],
  providers: [AnalyticsService, PeriodClosedListener],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
