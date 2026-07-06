import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { DomainEvent } from '../../common/events/domain-events';
import { EmailService } from '../../common/email/email.service';

async function sendSms(to: string, body: string): Promise<void> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_SMS_FROM;
  if (!sid || !token || !from || !to) return;
  try {
    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ From: from, To: to, Body: body }),
    });
  } catch (_) { /* non-blocking */ }
}

function fmtDate(s: string): string {
  try {
    return new Date(s).toLocaleString('es-ES', {
      weekday: 'short', day: 'numeric', month: 'short',
      hour: '2-digit', minute: '2-digit', timeZone: 'America/Chicago',
    });
  } catch {
    return s;
  }
}

@Injectable()
export class VisitsService {
  private readonly logger = new Logger(VisitsService.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
    private readonly bus: DomainEventBus,
    private readonly email: EmailService,
  ) {}

  private actor() {
    return { user_id: this.tenant.userId, role: this.tenant.role };
  }

  private async ownResidentId(client: import('pg').PoolClient): Promise<string | null> {
    const { rows } = await client.query(`SELECT id FROM residents WHERE user_id=$1`, [this.tenant.userId]);
    return rows[0]?.id ?? null;
  }

  async register(residentId: string, dto: { visitor_name: string; phone?: string; vehicle?: string; plate?: string; scheduled_at: string }) {
    return this.db.withTenantClient(async (client) => {
      if (this.tenant.role === 'RESIDENT') {
        const ownId = await this.ownResidentId(client);
        if (residentId !== ownId) throw new ForbiddenException('Cannot register a visitor for another resident');
      }

      const { rows: [residentUser] } = await client.query(
        `SELECT u.email, u.phone, u.first_name, u.last_name,
                rm.name AS room_name, p.name AS property_name, p.id AS property_id
           FROM residents r
           JOIN users u       ON u.id = r.user_id
           LEFT JOIN rooms rm ON rm.id = r.room_id
           LEFT JOIN properties p ON p.id = rm.property_id
          WHERE r.id = $1`,
        [residentId],
      );

      const { rows } = await client.query(
        `INSERT INTO resident_visits
           (resident_id, visitor_name, phone, vehicle, plate, scheduled_at, status, resident_email, resident_phone)
         VALUES ($1,$2,$3,$4,$5,$6,'PENDING_APPROVAL',$7,$8) RETURNING *`,
        [
          residentId, dto.visitor_name, dto.phone ?? null,
          dto.vehicle ?? null, dto.plate ?? null, dto.scheduled_at,
          residentUser?.email ?? null, residentUser?.phone ?? null,
        ],
      );
      const visit = rows[0];

      // Notify all admins/owners
      const { rows: admins } = await client.query(
        `SELECT email, first_name FROM users WHERE company_id=$1 AND role IN ('ADMIN','OWNER') AND status='ACTIVE'`,
        [this.tenant.companyId],
      );
      const adminUrl = `https://lolocoliving.com/admin/properties${residentUser?.property_id ? `/${residentUser.property_id}` : ''}`;
      for (const admin of admins) {
        try {
          await this.email.send({
            to: admin.email,
            subject: `Nueva solicitud de visita — ${dto.visitor_name}`,
            html: this.email.visitRequestedHtml({
              adminName: admin.first_name,
              residentName: `${residentUser?.first_name ?? ''} ${residentUser?.last_name ?? ''}`.trim(),
              visitorName: dto.visitor_name,
              room: residentUser?.room_name ?? 'N/A',
              property: residentUser?.property_name ?? 'LoLô Co-Living',
              scheduledAt: fmtDate(dto.scheduled_at),
              adminUrl,
              phone: dto.phone,
              vehicle: dto.vehicle,
              plate: dto.plate,
            }),
          });
        } catch (_) { /* non-blocking */ }
      }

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

  async approve(visitId: string, dto: { scheduled_end_at: string }) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE resident_visits SET status='APPROVED', approved_at=NOW(), scheduled_end_at=$1 WHERE id=$2 RETURNING *`,
        [dto.scheduled_end_at, visitId],
      );
      if (!rows[0]) throw new NotFoundException('Visit not found');
      const visit = rows[0];

      const { rows: [residentUser] } = await client.query(
        `SELECT u.email, u.phone, u.first_name, u.last_name, p.name AS property_name
           FROM residents r
           JOIN users u       ON u.id = r.user_id
           LEFT JOIN rooms rm ON rm.id = r.room_id
           LEFT JOIN properties p ON p.id = rm.property_id
          WHERE r.id = $1`,
        [visit.resident_id],
      );

      const property = residentUser?.property_name ?? 'LoLô Co-Living';

      if (residentUser?.email) {
        try {
          await this.email.send({
            to: residentUser.email,
            subject: `✅ Visita aprobada — ${visit.visitor_name}`,
            html: this.email.visitApprovedHtml({
              firstName: residentUser.first_name,
              visitorName: visit.visitor_name,
              scheduledAt: fmtDate(visit.scheduled_at),
              scheduledEndAt: fmtDate(dto.scheduled_end_at),
              property,
            }),
          });
        } catch (_) { /* non-blocking */ }
      }

      if (residentUser?.phone) {
        await sendSms(
          residentUser.phone,
          `LoLô Co-Living: Tu visita de ${visit.visitor_name} fue APROBADA ✅. Llegada: ${fmtDate(visit.scheduled_at)}. Salida antes de: ${fmtDate(dto.scheduled_end_at)}.`,
        );
      }

      return visit;
    });
  }

  async reject(visitId: string, dto: { reason?: string }) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE resident_visits SET status='REJECTED', rejected_at=NOW(), rejected_reason=$1 WHERE id=$2 RETURNING *`,
        [dto.reason ?? null, visitId],
      );
      if (!rows[0]) throw new NotFoundException('Visit not found');
      const visit = rows[0];

      const { rows: [residentUser] } = await client.query(
        `SELECT u.email, u.first_name FROM residents r JOIN users u ON u.id = r.user_id WHERE r.id = $1`,
        [visit.resident_id],
      );

      if (residentUser?.email) {
        try {
          await this.email.send({
            to: residentUser.email,
            subject: `Solicitud de visita no aprobada — ${visit.visitor_name}`,
            html: this.email.visitRejectedHtml({
              firstName: residentUser.first_name,
              visitorName: visit.visitor_name,
              scheduledAt: fmtDate(visit.scheduled_at),
              reason: dto.reason,
            }),
          });
        } catch (_) { /* non-blocking */ }
      }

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
      await this.bus.publish(DomainEvent.VISIT_ARRIVED, this.tenant.companyId, this.actor(), { resident_id: visit.resident_id }, { visit_id: visit.id, checkin_at: visit.checkin_at });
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
      await this.bus.publish(DomainEvent.VISIT_DEPARTED, this.tenant.companyId, this.actor(), { resident_id: visit.resident_id }, { visit_id: visit.id, checkout_at: visit.checkout_at });
      return visit;
    });
  }

  listProspectSlots(propertyId?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const conditions: string[] = ['s.company_id = $1'];
      const params: unknown[] = [this.tenant.companyId];
      if (propertyId) { params.push(propertyId); conditions.push(`p.id = $${params.length}`); }

      const { rows } = await client.query(
        `SELECT s.id, s.slot_datetime, s.duration_min, s.status AS slot_status,
                s.notes, s.bookings_count, s.max_bookings,
                r.name AS room_name, p.name AS property_name,
                pr.id AS prospect_id,
                pr.first_name AS prospect_first_name, pr.last_name AS prospect_last_name,
                pr.email AS prospect_email, pr.phone AS prospect_phone,
                sb.status AS booking_status, sb.confirmed_at
           FROM visit_slots s
           LEFT JOIN rooms r        ON r.id = s.room_id
           LEFT JOIN properties p   ON p.id = r.property_id
           LEFT JOIN slot_bookings sb ON sb.slot_id = s.id AND sb.status != 'CANCELLED'
           LEFT JOIN prospects pr   ON pr.id = sb.prospect_id
          WHERE ${conditions.join(' AND ')} AND s.status != 'CANCELLED'
          ORDER BY s.slot_datetime ASC
          LIMIT 100`,
        params,
      );
      return rows;
    });
  }

  listForResident(residentId: string) {
    return this.db.withTenantReadClient(async (client) => {
      if (this.tenant.role === 'RESIDENT') {
        const ownId = await this.ownResidentId(client);
        if (residentId !== ownId) throw new ForbiddenException("Cannot view another resident's visits");
      }
      const { rows } = await client.query(
        `SELECT * FROM resident_visits WHERE resident_id=$1 ORDER BY scheduled_at DESC`,
        [residentId],
      );
      return rows;
    });
  }

  listAll(date?: string, status?: string, propertyId?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const conditions: string[] = ['r.company_id = $1'];
      const params: unknown[] = [this.tenant.companyId];
      if (date) { params.push(date); conditions.push(`DATE(rv.scheduled_at) = $${params.length}`); }
      if (status) { params.push(status); conditions.push(`rv.status = $${params.length}`); }
      if (propertyId) { params.push(propertyId); conditions.push(`p.id = $${params.length}`); }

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
