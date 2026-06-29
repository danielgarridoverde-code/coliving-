import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';

interface CreateRuleDto {
  name: string;
  trigger_type: string;
  trigger_definition: unknown;
  action_sequence: unknown;
}

@Injectable()
export class AutomationService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
  ) {}

  createRule(dto: CreateRuleDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO automation_rules (company_id, name, trigger_type, trigger_definition, action_sequence)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        [this.tenant.companyId, dto.name, dto.trigger_type, JSON.stringify(dto.trigger_definition), JSON.stringify(dto.action_sequence)],
      );
      return rows[0];
    });
  }

  listRules(active?: boolean) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [this.tenant.companyId];
      const clauses = [`company_id=$1`];
      if (active !== undefined) { params.push(active); clauses.push(`active=$${params.length}`); }
      const { rows } = await client.query(`SELECT * FROM automation_rules WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC`, params);
      return rows;
    });
  }

  setRuleActive(id: string, active: boolean) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(`UPDATE automation_rules SET active=$2 WHERE id=$1 AND company_id=$3 RETURNING *`, [id, active, this.tenant.companyId]);
      if (!rows[0]) throw new NotFoundException('Rule not found');
      return rows[0];
    });
  }

  listWorkflowInstances(status?: string, relatedEntityId?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const conditions: string[] = [];
      const params: any[] = [];
      params.push(this.tenant.companyId); conditions.push(`company_id=$${params.length}`);
      if (status) { params.push(status); conditions.push(`status=$${params.length}`); }
      if (relatedEntityId) { params.push(relatedEntityId); conditions.push(`related_entity_id=$${params.length}`); }
      const where = `WHERE ${conditions.join(' AND ')}`;
      const { rows } = await client.query(`SELECT * FROM workflow_instances ${where} ORDER BY started_at DESC`, params);
      return rows;
    });
  }
}
