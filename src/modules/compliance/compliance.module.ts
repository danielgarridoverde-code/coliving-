import { Module } from '@nestjs/common';
import { ComplianceService } from './compliance.service';
import { ComplianceController } from './compliance.controller';
import { RuleViolationDetectedListener } from './listeners/rule-violation-detected.listener';

@Module({
  controllers: [ComplianceController],
  providers: [ComplianceService, RuleViolationDetectedListener],
  exports: [ComplianceService],
})
export class ComplianceModule {}
