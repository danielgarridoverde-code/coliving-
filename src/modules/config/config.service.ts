import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';

@Injectable()
export class ConfigDomainService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
  ) {}

  list(scopeType?: string, scopeId?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [this.tenant.companyId];
      const conditions: string[] = [`company_id=$1`];
      if (scopeType) { params.push(scopeType); conditions.push(`scope_type=$${params.length}`); }
      if (scopeId) { params.push(scopeId); conditions.push(`scope_id=$${params.length}`); }
      const { rows } = await client.query(`SELECT * FROM settings WHERE ${conditions.join(' AND ')} ORDER BY key`, params);
      return rows;
    });
  }

  upsert(scopeType: string, scopeId: string | null, key: string, value: unknown) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO settings (company_id, scope_type, scope_id, key, value, updated_by)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (scope_type, (COALESCE(scope_id, '00000000-0000-0000-0000-000000000000'::uuid)), key)
         DO UPDATE SET value=EXCLUDED.value, updated_by=EXCLUDED.updated_by, updated_at=now()
         RETURNING *`,
        [this.tenant.companyId, scopeType, scopeId, key, JSON.stringify(value), this.tenant.userId],
      );
      return rows[0];
    });
  }
}
