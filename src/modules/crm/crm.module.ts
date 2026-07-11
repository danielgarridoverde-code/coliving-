import { Module } from '@nestjs/common';
import { CrmService } from './crm.service';
import { CrmController } from './crm.controller';
import { ApplyController } from './apply.controller';
import { SlotSeederService } from './slot-seeder.service';
import { ComplianceModule } from '../compliance/compliance.module';

@Module({
  imports: [ComplianceModule],
  controllers: [CrmController, ApplyController],
  providers: [CrmService, SlotSeederService],
  exports: [CrmService],
})
export class CrmModule {}
