import { Module } from '@nestjs/common';
import { FraudService } from './fraud.service';
import { ComplianceController } from './compliance.controller';

@Module({
  providers: [FraudService],
  controllers: [ComplianceController],
  exports: [FraudService],  // Export for other modules
})
export class ComplianceModule {}
