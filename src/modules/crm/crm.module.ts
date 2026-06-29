import { Module } from '@nestjs/common';
import { CrmService } from './crm.service';
import { CrmController } from './crm.controller';
import { ApplyController } from './apply.controller';

@Module({
  controllers: [CrmController, ApplyController],
  providers: [CrmService],
  exports: [CrmService],
})
export class CrmModule {}
