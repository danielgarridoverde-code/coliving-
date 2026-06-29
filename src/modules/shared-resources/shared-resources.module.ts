import { Module } from '@nestjs/common';
import { SharedResourcesService } from './shared-resources.service';
import { SharedResourcesController } from './shared-resources.controller';
import { PremiumReassignmentListener } from './listeners/premium-reassignment.listener';

@Module({
  controllers: [SharedResourcesController],
  providers: [SharedResourcesService, PremiumReassignmentListener],
  exports: [SharedResourcesService],
})
export class SharedResourcesModule {}
