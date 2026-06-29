import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { DomainEvent } from '../../common/events/domain-events';
import { CreateReservationDto } from './dto/create-reservation.dto';

@Injectable()
export class SharedResourcesService {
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

  /** `uq_reservation_slot` enforces no-double-booking; unique violation -> 409. */
  async createReservation(dto: CreateReservationDto) {
    return this.db.withTenantClient(async (client) => {
      let residentId = dto.resident_id;
      if (this.tenant.role === 'RESIDENT') {
        const ownId = await this.ownResidentId(client);
        if (!ownId) throw new NotFoundException('No resident record for this user');
        residentId = ownId;
      }

      const { rows: resourceRows } = await client.query(`SELECT * FROM shared_resources WHERE id=$1`, [dto.resource_id]);
      const resource = resourceRows[0];
      if (!resource) throw new NotFoundException('Shared resource not found');

      let reservation;
      try {
        const { rows } = await client.query(
          `INSERT INTO reservations (company_id, resource_id, resident_id, start_time, end_time, is_premium, status)
           VALUES ($1,$2,$3,$4,$5,$6,'RESERVED') RETURNING *`,
          [this.tenant.companyId, dto.resource_id, residentId, dto.start_time, dto.end_time, dto.is_premium ?? false],
        );
        reservation = rows[0];
      } catch (err: unknown) {
        if (err instanceof Error && 'code' in err && (err as { code: string }).code === '23505') {
          throw new ConflictException('This slot is already reserved');
        }
        throw err;
      }

      const countColumn = reservation.is_premium ? 'premium_count' : 'normal_count';
      await client.query(
        `INSERT INTO equity_scores (resident_id, resource_type, ${countColumn})
         VALUES ($1,$2,1)
         ON CONFLICT (resident_id, resource_type) DO UPDATE SET ${countColumn} = equity_scores.${countColumn} + 1, updated_at=now()`,
        [residentId, resource.type],
      );

      await this.bus.publish(
        DomainEvent.RESERVATION_CREATED,
        this.tenant.companyId,
        this.actor(),
        { resident_id: residentId },
        { reservation_id: reservation.id, resource_id: dto.resource_id, start_time: dto.start_time, end_time: dto.end_time, is_premium: reservation.is_premium },
      );

      return reservation;
    });
  }

  /** Resident-initiated cancel (vs. admin release) — both update equity_scores. */
  async cancelReservation(id: string, reason: 'CANCELLED' | 'RELEASED' | 'NO_SHOW' = 'CANCELLED') {
    return this.db.withTenantClient(async (client) => {
      if (this.tenant.role === 'RESIDENT') {
        if (reason !== 'CANCELLED') {
          throw new ForbiddenException('Only an administrator can release or mark a reservation as no-show');
        }
        const { rows: existing } = await client.query(`SELECT resident_id FROM reservations WHERE id=$1`, [id]);
        if (!existing[0]) throw new NotFoundException('Reservation not found');
        const ownId = await this.ownResidentId(client);
        if (existing[0].resident_id !== ownId) {
          throw new ForbiddenException('Cannot cancel another resident\'s reservation');
        }
      }

      const { rows } = await client.query(
        `UPDATE reservations SET status=$2 WHERE id=$1 RETURNING *`,
        [id, reason === 'NO_SHOW' ? 'NO_SHOW' : 'CANCELLED'],
      );
      const reservation = rows[0];
      if (!reservation) throw new NotFoundException('Reservation not found');

      const { rows: resourceRows } = await client.query(`SELECT type FROM shared_resources WHERE id=$1`, [reservation.resource_id]);
      const resourceType = resourceRows[0].type;

      const column = reason === 'NO_SHOW' ? 'no_shows' : reason === 'RELEASED' ? 'releases' : 'cancellations';
      await client.query(
        `INSERT INTO equity_scores (resident_id, resource_type, ${column})
         VALUES ($1,$2,1)
         ON CONFLICT (resident_id, resource_type) DO UPDATE SET ${column} = equity_scores.${column} + 1, updated_at=now()`,
        [reservation.resident_id, resourceType],
      );

      const event = reason === 'NO_SHOW'
        ? DomainEvent.NO_SHOW_RECORDED
        : reason === 'RELEASED'
          ? DomainEvent.RESERVATION_RELEASED
          : DomainEvent.RESERVATION_CANCELLED;

      await this.bus.publish(
        event,
        this.tenant.companyId,
        this.actor(),
        { resident_id: reservation.resident_id },
        { reservation_id: reservation.id, resource_id: reservation.resource_id },
      );

      if (reason !== 'CANCELLED') {
        await this.bus.publish(
          DomainEvent.PREMIUM_SLOT_AVAILABLE,
          this.tenant.companyId,
          { user_id: null, role: 'SYSTEM' },
          {},
          { resource_id: reservation.resource_id, slot_start: reservation.start_time, slot_end: reservation.end_time },
        );
      }

      return reservation;
    });
  }

  getEquityScore(residentId: string) {
    return this.db.withTenantReadClient(async (client) => {
      if (this.tenant.role === 'RESIDENT') {
        const ownId = await this.ownResidentId(client);
        if (residentId !== ownId) {
          throw new ForbiddenException('Cannot view another resident\'s equity score');
        }
      }
      const { rows } = await client.query(`SELECT * FROM equity_scores WHERE resident_id=$1`, [residentId]);
      return rows;
    });
  }

  listReservations(resourceId?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const clauses: string[] = [];
      const params: unknown[] = [];
      params.push(this.tenant.companyId); clauses.push(`res.company_id=$${params.length}`);
      if (resourceId) { params.push(resourceId); clauses.push(`res.resource_id=$${params.length}`); }
      if (this.tenant.role === 'RESIDENT') {
        const ownId = await this.ownResidentId(client);
        params.push(ownId); clauses.push(`res.resident_id=$${params.length}`);
      }
      const where = `WHERE ${clauses.join(' AND ')}`;
      const limit = '';
      const { rows } = await client.query(
        `SELECT res.*, sr.name AS resource_name, sr.type AS resource_type, sr.property_id,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name
           FROM reservations res
           JOIN shared_resources sr ON sr.id = res.resource_id
           JOIN residents r ON r.id = res.resident_id
           JOIN users u ON u.id = r.user_id
           ${where}
          ORDER BY res.start_time DESC ${limit}`,
        params,
      );
      return rows;
    });
  }
}
