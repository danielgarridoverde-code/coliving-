import { Controller, Get, Query } from '@nestjs/common';
import { AuditService } from './audit.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('api/v1/audit')
@Roles('OWNER')
export class AuditController {
  constructor(private readonly audit: AuditService, private readonly tenant: TenantContext) {}

  @Get()
  list(@Query('entity_type') entityType?: string, @Query('entity_id') entityId?: string,
       @Query('from') from?: string, @Query('to') to?: string) {
    return this.audit.query(this.tenant.companyId, { entityType, entityId, from, to });
  }
}
