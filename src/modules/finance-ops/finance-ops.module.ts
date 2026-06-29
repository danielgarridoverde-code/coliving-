import { Module } from '@nestjs/common';
import { ContractActivatedListener } from './listeners/contract-activated.listener';
import { DepositSettlementListener } from './listeners/check-out-completed.listener';
import { FinanceOpsService } from './finance-ops.service';
import { FinanceOpsController } from './finance-ops.controller';

@Module({
  controllers: [FinanceOpsController],
  providers: [FinanceOpsService, ContractActivatedListener, DepositSettlementListener],
  exports: [FinanceOpsService],
})
export class FinanceOpsModule {}
