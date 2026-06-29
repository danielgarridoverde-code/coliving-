import { Module } from '@nestjs/common';
import { LeasingService } from './leasing.service';
import { LeasingController } from './leasing.controller';
import { RenewalWindowOpenedListener } from './listeners/renewal-window-opened.listener';

@Module({
  controllers: [LeasingController],
  providers: [LeasingService, RenewalWindowOpenedListener],
  exports: [LeasingService],
})
export class LeasingModule {}
