import { Module } from '@nestjs/common';
import { InvestmentService } from './investment.service';
import { InvestmentController } from './investment.controller';
import { InvestmentListeners } from './listeners/investment.listeners';

@Module({
  controllers: [InvestmentController],
  providers: [InvestmentService, InvestmentListeners],
  exports: [InvestmentService],
})
export class InvestmentModule {}
