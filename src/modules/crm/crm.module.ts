import { Module } from '@nestjs/common';
import { CrmService } from './crm.service';
import { CrmController } from './crm.controller';
import { ApplyController } from './apply.controller';
import { SlotSeederService } from './slot-seeder.service';

@Module({
  controllers: [CrmController, ApplyController],
  providers: [CrmService, SlotSeederService],
  exports: [CrmService],
})
export class CrmModule {}
