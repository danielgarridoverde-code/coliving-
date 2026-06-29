import { Body, Controller, Get, Put, Query } from '@nestjs/common';
import { ConfigDomainService } from './config.service';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('api/v1/settings')
export class ConfigDomainController {
  constructor(private readonly config: ConfigDomainService) {}

  @Roles('ADMIN')
  @Get()
  list(@Query('scope_type') scopeType?: string, @Query('scope_id') scopeId?: string) {
    return this.config.list(scopeType, scopeId);
  }

  @Roles('ADMIN')
  @Put()
  upsert(@Body() body: { scope_type: string; scope_id?: string; key: string; value: unknown }) {
    return this.config.upsert(body.scope_type, body.scope_id ?? null, body.key, body.value);
  }
}
