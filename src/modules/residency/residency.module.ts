import { Module } from '@nestjs/common';
import { ResidencyService } from './residency.service';
import { ResidencyController } from './residency.controller';
import { ResidencyListeners } from './listeners/residency.listeners';
import { FilesModule } from '../files/files.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [FilesModule, AuditModule],
  controllers: [ResidencyController],
  providers: [ResidencyService, ResidencyListeners],
  exports: [ResidencyService],
})
export class ResidencyModule {}
