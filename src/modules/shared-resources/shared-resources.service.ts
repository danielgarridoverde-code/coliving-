import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { DomainEvent } from '../../common/events/domain-events';
import { EmailService } from '../../common/email/email.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { CreateResourceBookingDto } from './dto/create-resource-booking.dto';

interface KitchenBlock { id: string; startH: number; startM: number; endH: number; endM: number; prime: boolean }
interface LaundryBlock { id: string; startH: number; startM: number; endH: number; endM: number }

/**
 * Canonical block schedule.
 * KITCHEN: breakfast 6:00-10:30 AM is free (no reservation).
 *          Reservation blocks start at 10:30 AM — 8 blocks of 1h30m.
 * LAUNDRY: 5 blocks of 2h30m (8:00 AM – 8:30 PM). Max 2 loads/week.
 */
const KITCHEN_BLOCKS: KitchenBlock[] = [
  { id: 'k0', startH: 10, startM: 30, endH: 12, endM: 0,  prime: false },
  { id: 'k1', startH: 12, startM: 0,  endH: 13, endM: 30, prime: false },
  { id: 'k2', startH: 13, startM: 30, endH: 15, endM: 0,  prime: false },
  { id: 'k3', startH: 15, startM: 0,  endH: 16, endM: 30, prime: false },
  { id: 'k4', startH: 16, startM: 30, endH: 18, endM: 0,  prime: true  },
  { id: 'k5', startH: 18, startM: 0,  endH: 19, endM: 30, prime: true  },
  { id: 'k6', startH: 19, startM: 30, endH: 21, endM: 0,  prime: true  },
  { id: 'k7', startH: 21, startM: 0,  endH: 22, endM: 30, prime: true  },
];

const LAUNDRY_BLOCKS: LaundryBlock[] = [
  { id: 'l0', startH: 8,  startM: 0,  endH: 10, endM: 30 },
  { id: 'l1', startH: 10, startM: 30, endH: 13, endM: 0  },
  { id: 'l2', startH: 13, startM: 0,  endH: 15, endM: 30 },
  { id: 'l3', startH: 15, startM: 30, endH: 18, endM: 0  },
  { id: 'l4', startH: 18, startM: 0,  endH: 20, endM: 30 },
];

const LAUNDRY_WEEKLY_CAP = 2;
const KITCHEN_WEEKLY_PRIME_CAP = 2;

function pad(n: number) { return String(n).padStart(2, '0'); }
function blockTimes(date: string, b: { startH: number; startM: number; endH: number; endM: number }) {
  return {
    start: `${date}T${pad(b.startH)}:${pad(b.startM)}:00`,
    end:   `${date}T${pad(b.endH)}:${pad(b.endM)}:00`,
  };
}
function isUniqueViolation(err: unknown): boolean {
  return err instanceof Error && 'code' in err && (err as { code: string }).code === '23505';
}

@Injectable()
export class SharedResourcesService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
    private readonly bus: DomainEventBus,
    private readonly email: EmailService,
  ) {}

  private async sendBookingEmail(
    client: import('pg').PoolClient,
    residentId: string,
    resource: string,
    date: string,
    blockLabel: string,
  ) {
    try {
      const { rows } = await client.query(
        `SELECT u.email, u.first_name FROM residents r JOIN users u ON u.id=r.user_id WHERE r.id=$1`,
        [residentId],
      );
      if (rows[0]?.email) {
        const dateLabel = new Date(date + 'T12:00:00').toLocaleDateString('es-US', { weekday: 'long', month: 'long', day: 'numeric' });
        await this.email.send({
          to: rows[0].email,
          subject: `LoLô — Reserva confirmada: ${resource}`,
          html: this.email.bookingConfirmHtml({
            firstName: rows[0].first_name ?? 'Residente',
            resource,
            date: dateLabel,
            block: blockLabel,
          }),
        });
      }
    } catch { /* non-blocking */ }
  }

  private actor() { return { user_id: this.tenant.userId, role: this.tenant.role }; }

  private async ownResidentId(client: import('pg').PoolClient): Promise<string | null> {
    const { rows } = await client.query(`SELECT id FROM residents WHERE user_id=$1`, [this.tenant.userId]);
    return rows[0]?.id ?? null;
  }

  private async partnerResidentId(client: import('pg').PoolClient, residentId: string): Promise<string | null> {
    const { rows } = await client.query(`SELECT partner_resident_id FROM residents WHERE id=$1`, [residentId]);
    return rows[0]?.partner_resident_id ?? null;
  }

  private async bumpEquity(client: import('pg').PoolClient, residentId: string, resourceType: string, isPremium: boolean) {
    const col = isPremium ? 'premium_count' : 'normal_count';
    await client.query(
      `INSERT INTO equity_scores (resident_id, resource_type, ${col}) VALUES ($1,$2,1)
       ON CONFLICT (resident_id, resource_type) DO UPDATE SET ${col} = equity_scores.${col} + 1, updated_at=now()`,
      [residentId, resourceType],
    );
  }

  // ── Generic reservation (admin tooling / PARKING / GYM etc.) ─────────────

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
        if (isUniqueViolation(err)) throw new ConflictException('This slot is already reserved');
        throw err;
      }

      await this.bumpEquity(client, residentId!, resource.type, reservation.is_premium);
      await this.bus.publish(
        DomainEvent.RESERVATION_CREATED, this.tenant.companyId, this.actor(),
        { resident_id: residentId },
        { reservation_id: reservation.id, resource_id: dto.resource_id, start_time: dto.start_time, end_time: dto.end_time, is_premium: reservation.is_premium },
      );
      return reservation;
    });
  }

  // ── Kitchen / Laundry fairness engine ────────────────────────────────────

  async createBooking(dto: CreateResourceBookingDto) {
    return this.db.withTenantClient(async (client) => {
      let residentId = dto.resident_id;
      if (this.tenant.role === 'RESIDENT' || !residentId) {
        const ownId = await this.ownResidentId(client);
        if (!ownId) throw new NotFoundException('No resident record for this user');
        residentId = this.tenant.role === 'RESIDENT' ? ownId : (residentId ?? ownId);
      }

      const { rows: resourceRows } = await client.query(
        `SELECT * FROM shared_resources WHERE company_id=$1 AND type=$2`,
        [this.tenant.companyId, dto.resource_type],
      );
      const resource = resourceRows[0];
      if (!resource) throw new NotFoundException('Shared resource not configured for this property');

      if (dto.resource_type === 'KITCHEN') {
        return this.bookKitchen(client, resource, residentId!, dto.date, dto.block_id, !!dto.extended);
      }
      return this.bookLaundry(client, resource, residentId!, dto.date, dto.block_id, !!dto.extended);
    });
  }

  // ── Resource access management ────────────────────────────────────────────

  async getResidentResourceAccess(residentId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT id, allowed_resources FROM residents WHERE id=$1 AND company_id=$2`,
        [residentId, this.tenant.companyId],
      );
      if (!rows[0]) throw new NotFoundException('Resident not found');
      return { resident_id: residentId, allowed_resources: rows[0].allowed_resources ?? [] };
    });
  }

  async updateResidentResourceAccess(residentId: string, allowedResources: string[]) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE residents SET allowed_resources=$1 WHERE id=$2 AND company_id=$3 RETURNING id, allowed_resources`,
        [allowedResources, residentId, this.tenant.companyId],
      );
      if (!rows[0]) throw new NotFoundException('Resident not found');
      return { resident_id: residentId, allowed_resources: rows[0].allowed_resources };
    });
  }

  private async checkResourceAccess(client: import('pg').PoolClient, residentId: string, resourceType: string) {
    const { rows } = await client.query(
      `SELECT allowed_resources FROM residents WHERE id=$1`,
      [residentId],
    );
    const allowed: string[] = rows[0]?.allowed_resources ?? ['KITCHEN', 'LAUNDRY', 'PARKING', 'GYM'];
    if (!allowed.includes(resourceType)) {
      throw new ForbiddenException(`No tienes acceso a ${resourceType === 'KITCHEN' ? 'la cocina' : 'la lavandería'}. Contacta al administrador.`);
    }
  }

  private async bookKitchen(
    client: import('pg').PoolClient,
    resource: { id: string; type: string },
    residentId: string,
    date: string,
    blockId: string,
    extended: boolean,
  ) {
    await this.checkResourceAccess(client, residentId, 'KITCHEN');
    const block = KITCHEN_BLOCKS.find((b) => b.id === blockId);
    if (!block) throw new NotFoundException('Invalid kitchen block');
    if (date < new Date().toISOString().slice(0, 10)) throw new ConflictException('No puedes reservar en fechas pasadas.');

    // Rule 1 — max 1 kitchen block per day per resident
    const { rows: todayRows } = await client.query(
      `SELECT 1 FROM reservations WHERE resource_id=$1 AND resident_id=$2 AND status IN ('RESERVED','ACTIVE') AND start_time::date=$3::date`,
      [resource.id, residentId, date],
    );
    if (todayRows[0]) throw new ConflictException('Ya tienes un turno reservado para este día. Solo se permite 1 bloque por día.');

    if (block.prime) {
      // Rule 2 — max 2 PRIME per week, shared between couple
      const partnerId = await this.partnerResidentId(client, residentId);
      const poolIds = partnerId ? [residentId, partnerId] : [residentId];
      const { rows: primeRows } = await client.query(
        `SELECT count(*)::int AS n FROM reservations
           WHERE resource_id=$1 AND resident_id = ANY($2) AND is_premium=true AND status IN ('RESERVED','ACTIVE')
             AND start_time >= date_trunc('week', $3::date) AND start_time < date_trunc('week', $3::date) + interval '7 days'`,
        [resource.id, poolIds, date],
      );
      if (primeRows[0].n >= KITCHEN_WEEKLY_PRIME_CAP) {
        throw new ConflictException(
          `Ya usaste tus ${KITCHEN_WEEKLY_PRIME_CAP} horarios PRIME esta semana${partnerId ? ' (compartido con tu habitación pareja)' : ''}. Prueba un horario no PRIME.`,
        );
      }
      // Rule 3 — no same PRIME block two days in a row
      const { rows: consecRows } = await client.query(
        `SELECT 1 FROM reservations WHERE resource_id=$1 AND resident_id=$2 AND block_id=$3 AND status IN ('RESERVED','ACTIVE')
           AND start_time::date = ($4::date - interval '1 day')::date`,
        [resource.id, residentId, blockId, date],
      );
      if (consecRows[0]) throw new ConflictException('No puedes reservar el mismo horario PRIME dos días seguidos. Elige otro horario PRIME diferente.');
    }

    const { start, end } = blockTimes(date, block);
    let reservation;
    try {
      const { rows } = await client.query(
        `INSERT INTO reservations (company_id, resource_id, resident_id, start_time, end_time, is_premium, status, block_id)
         VALUES ($1,$2,$3,$4,$5,$6,'RESERVED',$7) RETURNING *`,
        [this.tenant.companyId, resource.id, residentId, start, end, block.prime, blockId],
      );
      reservation = rows[0];
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictException('Este turno ya fue reservado por otro residente.');
      throw err;
    }

    await this.bumpEquity(client, residentId, 'KITCHEN', block.prime);
    await this.bus.publish(
      DomainEvent.RESERVATION_CREATED, this.tenant.companyId, this.actor(),
      { resident_id: residentId },
      { reservation_id: reservation.id, resource_id: resource.id, start_time: start, end_time: end, is_premium: block.prime },
    );

    const blockLabel = `${pad(block.startH)}:${pad(block.startM)} – ${pad(block.endH)}:${pad(block.endM)}`;
    this.sendBookingEmail(client, residentId, 'Cocina', date, blockLabel + (block.prime ? ' ⭐ PRIME' : ''));

    // Optional extension — book the next consecutive block (3h total). Silently skips if next is taken.
    let extension = null;
    if (extended) {
      const idx = KITCHEN_BLOCKS.findIndex((b) => b.id === blockId);
      const nextBlock = KITCHEN_BLOCKS[idx + 1];
      if (nextBlock) {
        const { start: ns, end: ne } = blockTimes(date, nextBlock);
        try {
          const { rows } = await client.query(
            `INSERT INTO reservations (company_id, resource_id, resident_id, start_time, end_time, is_premium, status, block_id, load_count, paired_reservation_id)
             VALUES ($1,$2,$3,$4,$5,$6,'RESERVED',$7,0,$8) RETURNING *`,
            [this.tenant.companyId, resource.id, residentId, ns, ne, nextBlock.prime, nextBlock.id, reservation.id],
          );
          extension = rows[0];
          await client.query(`UPDATE reservations SET paired_reservation_id=$1 WHERE id=$2`, [extension.id, reservation.id]);
        } catch (err) {
          if (!isUniqueViolation(err)) throw err;
          // Next block taken by another resident — keep single block, matching front-end fallback.
        }
      }
    }

    return { ...reservation, extension };
  }

  private async bookLaundry(
    client: import('pg').PoolClient,
    resource: { id: string; type: string },
    residentId: string,
    date: string,
    blockId: string,
    extended: boolean,
  ) {
    await this.checkResourceAccess(client, residentId, 'LAUNDRY');
    const idx = LAUNDRY_BLOCKS.findIndex((b) => b.id === blockId);
    const block = LAUNDRY_BLOCKS[idx];
    if (!block) throw new NotFoundException('Invalid laundry block');
    if (date < new Date().toISOString().slice(0, 10)) throw new ConflictException('No puedes reservar en fechas pasadas.');

    const requestedLoads = extended ? 2 : 1;

    // Rule — max 4 loads per week
    const { rows: weekRows } = await client.query(
      `SELECT COALESCE(sum(load_count),0)::int AS n FROM reservations
         WHERE resource_id=$1 AND resident_id=$2 AND status IN ('RESERVED','ACTIVE')
           AND start_time >= date_trunc('week', $3::date) AND start_time < date_trunc('week', $3::date) + interval '7 days'`,
      [resource.id, residentId, date],
    );
    const used = weekRows[0].n;
    if (used + requestedLoads > LAUNDRY_WEEKLY_CAP) {
      throw new ConflictException(`Solo te quedan ${Math.max(0, LAUNDRY_WEEKLY_CAP - used)} carga(s) esta semana.`);
    }

    // For 2-load booking, verify consecutive slot is free
    let nextBlock: LaundryBlock | undefined;
    if (extended) {
      nextBlock = LAUNDRY_BLOCKS[idx + 1];
      if (!nextBlock) throw new ConflictException('No hay bloque siguiente disponible para 2 cargas.');
      const { rows: nb } = await client.query(
        `SELECT 1 FROM reservations WHERE resource_id=$1 AND status IN ('RESERVED','ACTIVE') AND block_id=$2 AND start_time::date=$3::date`,
        [resource.id, nextBlock.id, date],
      );
      if (nb[0]) throw new ConflictException('El siguiente bloque ya está reservado. Elige otro horario.');
    }

    const { start, end } = blockTimes(date, block);
    let reservation;
    try {
      const { rows } = await client.query(
        `INSERT INTO reservations (company_id, resource_id, resident_id, start_time, end_time, is_premium, status, block_id, load_count)
         VALUES ($1,$2,$3,$4,$5,false,'RESERVED',$6,$7) RETURNING *`,
        [this.tenant.companyId, resource.id, residentId, start, end, blockId, requestedLoads],
      );
      reservation = rows[0];
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictException('Este turno ya fue reservado por otro residente.');
      throw err;
    }

    await this.bumpEquity(client, residentId, 'LAUNDRY', false);
    await this.bus.publish(
      DomainEvent.RESERVATION_CREATED, this.tenant.companyId, this.actor(),
      { resident_id: residentId },
      { reservation_id: reservation.id, resource_id: resource.id, start_time: start, end_time: end, is_premium: false },
    );

    const lndLabel = `${pad(block.startH)}:${pad(block.startM)} – ${pad(block.endH)}:${pad(block.endM)} · ${requestedLoads} carga(s)`;
    this.sendBookingEmail(client, residentId, 'Lavandería', date, lndLabel);

    let extension = null;
    if (extended && nextBlock) {
      const { start: ns, end: ne } = blockTimes(date, nextBlock);
      try {
        const { rows } = await client.query(
          `INSERT INTO reservations (company_id, resource_id, resident_id, start_time, end_time, is_premium, status, block_id, load_count, paired_reservation_id)
           VALUES ($1,$2,$3,$4,$5,false,'RESERVED',$6,0,$7) RETURNING *`,
          [this.tenant.companyId, resource.id, residentId, ns, ne, nextBlock.id, reservation.id],
        );
        extension = rows[0];
        await client.query(`UPDATE reservations SET paired_reservation_id=$1 WHERE id=$2`, [extension.id, reservation.id]);
      } catch (err) {
        if (isUniqueViolation(err)) throw new ConflictException('El siguiente bloque ya fue reservado. Intenta de nuevo.');
        throw err;
      }
    }

    return { ...reservation, extension };
  }

  /** All active bookings for a resource type — all residents see the full shared calendar. */
  async listResourceBookings(resourceType: 'KITCHEN' | 'LAUNDRY', weekStart?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows: resourceRows } = await client.query(
        `SELECT id FROM shared_resources WHERE company_id=$1 AND type=$2`,
        [this.tenant.companyId, resourceType],
      );
      const resource = resourceRows[0];
      if (!resource) return [];

      const params: unknown[] = [resource.id];
      let where = `r.resource_id=$1 AND r.status IN ('RESERVED','ACTIVE')`;
      if (weekStart) {
        params.push(weekStart);
        where += ` AND r.start_time >= date_trunc('week', $${params.length}::date) AND r.start_time < date_trunc('week', $${params.length}::date) + interval '7 days'`;
      }
      const { rows } = await client.query(
        `SELECT r.id, r.block_id, r.start_time, r.end_time, r.is_premium, r.load_count, r.resident_id, r.paired_reservation_id,
                u.first_name AS resident_first_name, rm.name AS room_name
           FROM reservations r
           JOIN residents res ON res.id = r.resident_id
           JOIN users u ON u.id = res.user_id
           LEFT JOIN rooms rm ON rm.id = res.room_id
          WHERE ${where}
          ORDER BY r.start_time ASC`,
        params,
      );
      return rows;
    });
  }

  // ── Cancel — cascades to paired extension block ───────────────────────────

  async cancelReservation(id: string, reason: 'CANCELLED' | 'RELEASED' | 'NO_SHOW' = 'CANCELLED') {
    return this.db.withTenantClient(async (client) => {
      const cancelled = await this.cancelOne(client, id, reason, true);

      // Cascade: cancel the linked block of a 2-block booking, in either direction.
      if (cancelled.paired_reservation_id) {
        await this.cancelOne(client, cancelled.paired_reservation_id, reason, false).catch(() => null);
      } else {
        const { rows } = await client.query(
          `SELECT id FROM reservations WHERE paired_reservation_id=$1 AND status IN ('RESERVED','ACTIVE')`,
          [id],
        );
        if (rows[0]) await this.cancelOne(client, rows[0].id, reason, false).catch(() => null);
      }

      return cancelled;
    });
  }

  private async cancelOne(
    client: import('pg').PoolClient,
    id: string,
    reason: 'CANCELLED' | 'RELEASED' | 'NO_SHOW',
    enforceOwnership: boolean,
  ) {
    if (enforceOwnership && this.tenant.role === 'RESIDENT') {
      if (reason !== 'CANCELLED') throw new ForbiddenException('Only an administrator can release or mark a reservation as no-show');
      const { rows: existing } = await client.query(`SELECT resident_id FROM reservations WHERE id=$1`, [id]);
      if (!existing[0]) throw new NotFoundException('Reservation not found');
      const ownId = await this.ownResidentId(client);
      if (existing[0].resident_id !== ownId) throw new ForbiddenException('Cannot cancel another resident\'s reservation');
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
      `INSERT INTO equity_scores (resident_id, resource_type, ${column}) VALUES ($1,$2,1)
       ON CONFLICT (resident_id, resource_type) DO UPDATE SET ${column} = equity_scores.${column} + 1, updated_at=now()`,
      [reservation.resident_id, resourceType],
    );

    const event = reason === 'NO_SHOW' ? DomainEvent.NO_SHOW_RECORDED
      : reason === 'RELEASED'           ? DomainEvent.RESERVATION_RELEASED
                                        : DomainEvent.RESERVATION_CANCELLED;

    await this.bus.publish(event, this.tenant.companyId, this.actor(),
      { resident_id: reservation.resident_id },
      { reservation_id: reservation.id, resource_id: reservation.resource_id },
    );

    if (reason !== 'CANCELLED') {
      await this.bus.publish(DomainEvent.PREMIUM_SLOT_AVAILABLE, this.tenant.companyId,
        { user_id: null, role: 'SYSTEM' }, {},
        { resource_id: reservation.resource_id, slot_start: reservation.start_time, slot_end: reservation.end_time },
      );
    }

    return reservation;
  }

  // ── Equity + generic list ─────────────────────────────────────────────────

  getEquityScore(residentId: string) {
    return this.db.withTenantReadClient(async (client) => {
      if (this.tenant.role === 'RESIDENT') {
        const ownId = await this.ownResidentId(client);
        if (residentId !== ownId) throw new ForbiddenException('Cannot view another resident\'s equity score');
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
      const { rows } = await client.query(
        `SELECT res.*, sr.name AS resource_name, sr.type AS resource_type, sr.property_id,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name
           FROM reservations res
           JOIN shared_resources sr ON sr.id = res.resource_id
           JOIN residents r ON r.id = res.resident_id
           JOIN users u ON u.id = r.user_id
          WHERE ${clauses.join(' AND ')}
          ORDER BY res.start_time DESC`,
        params,
      );
      return rows;
    });
  }
}
