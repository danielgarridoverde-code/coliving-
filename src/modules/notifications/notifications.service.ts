import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
  ) {}

  list(status?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const params: any[] = [this.tenant.userId];
      let where = `user_id=$1`;
      if (status === 'UNREAD') {
        where += ` AND status != 'READ'`;
      } else if (status) {
        params.push(status);
        where += ` AND status=$${params.length}`;
      }
      const { rows } = await client.query(
        `SELECT * FROM notifications WHERE ${where} ORDER BY created_at DESC LIMIT 100`,
        params,
      );
      return rows;
    });
  }

  markRead(id: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE notifications SET status='READ', read_at=now() WHERE id=$1 AND user_id=$2 RETURNING *`,
        [id, this.tenant.userId],
      );
      return rows[0];
    });
  }

  async broadcast(dto: { title: string; message?: string; priority?: string; property_id?: string }) {
    return this.db.withTenantClient(async (client) => {
      let sql = `
        SELECT DISTINCT u.id AS user_id
          FROM residents res
          JOIN users u   ON u.id = res.user_id
          LEFT JOIN rooms rm ON rm.id = res.room_id
         WHERE res.company_id = $1 AND res.status = 'ACTIVE'`;
      const params: unknown[] = [this.tenant.companyId];
      if (dto.property_id) {
        params.push(dto.property_id);
        sql += ` AND rm.property_id = $${params.length}`;
      }
      const { rows: recipients } = await client.query(sql, params);
      if (recipients.length === 0) return { sent: 0 };

      const valueClauses = recipients.map((_, i) => {
        const b = i * 5;
        return `($${b+1},$${b+2},$${b+3},$${b+4},$${b+5},'IN_APP','DELIVERED',now())`;
      }).join(',');
      const insertParams: unknown[] = [];
      for (const r of recipients) {
        insertParams.push(this.tenant.companyId, r.user_id, dto.title, dto.message ?? null, dto.priority ?? 'MEDIUM');
      }
      await client.query(
        `INSERT INTO notifications(company_id,user_id,title,message,priority,channel,status,sent_at) VALUES ${valueClauses}`,
        insertParams,
      );
      return { sent: recipients.length };
    });
  }

  sendToUser(dto: { user_id: string; title: string; message?: string; priority?: string }) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO notifications (company_id, user_id, title, message, priority, channel, status, sent_at)
         VALUES ($1, $2, $3, $4, $5, 'IN_APP', 'DELIVERED', now()) RETURNING *`,
        [
          this.tenant.companyId,
          dto.user_id,
          dto.title,
          dto.message ?? null,
          dto.priority ?? 'MEDIUM',
        ],
      );
      return rows[0];
    });
  }
}
