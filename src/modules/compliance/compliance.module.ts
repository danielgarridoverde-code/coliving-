import { Module } from '@nestjs/common';
import { FraudService } from './fraud.service';
import { DocuSignService } from './docusign.service';
import { ComplianceController } from './compliance.controller';

@Module({
  providers: [FraudService, DocuSignService],
  controllers: [ComplianceController],
  exports: [FraudService, DocuSignService],  // Export for other modules
})
export class ComplianceModule {}
