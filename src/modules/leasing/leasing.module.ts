import { Module } from '@nestjs/common';
import { LeasingService } from './leasing.service';
import { LeasingController } from './leasing.controller';
import { RenewalWindowOpenedListener } from './listeners/renewal-window-opened.listener';
import { EmailModule } from '../../common/email/email.module';
import { ComplianceModule } from '../compliance/compliance.module';

@Module({
  imports: [EmailModule, ComplianceModule],
  controllers: [LeasingController],
  providers: [LeasingService, RenewalWindowOpenedListener],
  exports: [LeasingService],
})
export class LeasingModule {}
