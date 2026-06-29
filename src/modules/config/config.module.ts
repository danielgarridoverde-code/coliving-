import { Module } from '@nestjs/common';
import { ConfigDomainService } from './config.service';
import { ConfigDomainController } from './config.controller';

@Module({
  controllers: [ConfigDomainController],
  providers: [ConfigDomainService],
  exports: [ConfigDomainService],
})
export class ConfigDomainModule {}
