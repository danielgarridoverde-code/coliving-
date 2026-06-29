import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { DomainEvent } from '../../common/events/domain-events';

@Injectable()
export class VisitsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
    private readonly bus: DomainEventBus,
  ) {}

  private actor() {
    return { user_id: this.tenant.userId, role: this.tenant.role };
  }

  /** Resolves the calling RESIDENT's own residents.id, for ownership checks. */
  private async ownResidentId(client: import('pg').PoolClient): Promise<string | null> {
    const { rows } = await client.query(`SELECT id FROM residents WHERE user_id=$1`, [this.tenant.userId]);
    return rows[0]?.id ?? null;
  }

  async register(residentId: string, dto: { visitor_name: string; phone?: string; vehicle?: string; plate?: string; scheduled_at: string }) {
    return this.db.withTenantClient(async (client) => {
      if (this.tenant.role === 'RESIDENT') {
        const ownId = await this.ownResidentId(client);
        if (residentId !== ownId) {
          throw new ForbiddenException('Cannot register a visitor for another resident');
        }
      }

      const { rows } = await client.query(
        `INSERT INTO resident_visits (resident_id, visitor_name, phone, vehicle, plate, scheduled_at, status)
         VALUES ($1,$2,$3,$4,$5,$6,'REGISTERED') RETURNING *`,
        [residentId, dto.visitor_name, dto.phone ?? null, dto.vehicle ?? null, dto.plate ?? null, dto.scheduled_at],
      );
      const visit = rows[0];

      await this.bus.publish(
        DomainEvent.RESIDENT_VISIT_REGISTERED,
        this.tenant.companyId,
        this.actor(),
        { resident_id: residentId },
        { visit_id: visit.id, visitor_name: visit.visitor_name, scheduled_at: visit.scheduled_at },
      );

      return visit;
    });
  }

  async checkIn(visitId: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE resident_visits SET checkin_at=now(), status='ARRIVED' WHERE id=$1 RETURNING *`,
        [visitId],
      );
      if (!rows[0]) throw new NotFoundException('Visit not found');
      const visit = rows[0];

      await this.bus.publish(
        DomainEvent.VISIT_ARRIVED,
        this.tenant.companyId,
        this.actor(),
        { resident_id: visit.resident_id },
        { visit_id: visit.id, checkin_at: visit.checkin_at },
      );

      return visit;
    });
  }

  async checkOut(visitId: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE resident_visits SET checkout_at=now(), status='DEPARTED' WHERE id=$1 RETURNING *`,
        [visitId],
      );
      if (!rows[0]) throw new NotFoundException('Visit not found');
      const visit = rows[0];

      await this.bus.publish(
        DomainEvent.VISIT_DEPARTED,
        this.tenant.companyId,
        this.actor(),
        { resident_id: visit.resident_id },
        { visit_id: visit.id, checkout_at: visit.checkout_at },
      );

      return visit;
    });
  }

  listForResident(residentId: string) {
    return this.db.withTenantReadClient(async (client) => {
      if (this.tenant.role === 'RESIDENT') {
        const ownId = await this.ownResidentId(client);
        if (residentId !== ownId) {
          throw new ForbiddenException('Cannot view another resident\'s visits');
        }
      }
      const { rows } = await client.query(`SELECT * FROM resident_visits WHERE resident_id=$1 ORDER BY scheduled_at DESC`, [residentId]);
      return rows;
    });
  }

  listAll(date?: string, status?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const conditions: string[] = ['r.company_id = $1'];
      const params: unknown[] = [this.tenant.companyId];
      if (date) { params.push(date); conditions.push(`DATE(rv.scheduled_at) = $${params.length}`); }
      if (status) { params.push(status); conditions.push(`rv.status = $${params.length}`); }

      const { rows } = await client.query(
        `SELECT rv.*,
                u.first_name, u.last_name,
                rm.name AS room_name,
                p.name  AS property_name
           FROM resident_visits rv
           JOIN residents r   ON r.id = rv.resident_id
           JOIN users u       ON u.id = r.user_id
           LEFT JOIN rooms rm ON rm.id = r.room_id
           LEFT JOIN properties p ON p.id = rm.property_id
          WHERE ${conditions.join(' AND ')}
          ORDER BY rv.scheduled_at ASC`,
        params,
      );
      return rows;
    });
  }
}
