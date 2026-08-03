import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { DomainEvent } from '../../common/events/domain-events';
import { EmailService } from '../../common/email/email.service';
import { CreateTicketDto } from './dto/create-ticket.dto';

/** Default category->priority map, overridable via settings('operations.category_priority_map'). */
const DEFAULT_CATEGORY_PRIORITY: Record<string, string> = {
  TRASH: 'MEDIUM', BATHROOM: 'HIGH', KITCHEN_DIRTY: 'MEDIUM', KITCHEN_OCCUPIED: 'LOW',
  HOT: 'HIGH', COLD: 'HIGH', DAMAGE_ROOM: 'HIGH', DAMAGE_COMMON: 'HIGH', OTHER: 'LOW',
};

/** Etiquetas de categoría en español para los correos de ticket. */
const CATEGORY_ES: Record<string, string> = {
  TRASH: 'Basura / Limpieza', BATHROOM: 'Baño', KITCHEN_DIRTY: 'Cocina sucia',
  KITCHEN_OCCUPIED: 'Cocina ocupada', HOT: 'Calor / Ventilación', COLD: 'Frío / Calefacción',
  DAMAGE_ROOM: 'Daño en habitación', DAMAGE_COMMON: 'Daño área común', OTHER: 'Otro',
};

@Injectable()
export class OperationsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
    private readonly bus: DomainEventBus,
    private readonly email: EmailService,
  ) {}

  private actor() {
    return { user_id: this.tenant.userId, role: this.tenant.role };
  }

  private async getSetting<T>(client: import('pg').PoolClient, key: string, fallback: T): Promise<T> {
    const { rows } = await client.query(
      `SELECT value FROM settings WHERE company_id=$1 AND scope_type='COMPANY' AND key=$2`,
      [this.tenant.companyId, key],
    );
    return rows[0] ? (rows[0].value as T) : fallback;
  }

  /** Resolves the calling RESIDENT's own residents.id/room_id/property_id, for portal ticket scoping. */
  private async residentContext(client: import('pg').PoolClient): Promise<{ resident_id: string; room_id: string | null; property_id: string | null } | null> {
    const { rows } = await client.query(
      `SELECT r.id AS resident_id, r.room_id, rm.property_id
         FROM residents r LEFT JOIN rooms rm ON rm.id = r.room_id
        WHERE r.user_id=$1`,
      [this.tenant.userId],
    );
    return rows[0] ?? null;
  }

  // ---------------------------------------------------------------------
  // Tickets
  // ---------------------------------------------------------------------

  /**
   * "Ticket Triage & SLA" automation_rule, steps 1-2: assigns priority via
   * category_priority_map and auto-assigns from the maintenance_pool
   * setting (array of user ids), round-robin by least-open-tickets.
   */
  async createTicket(dto: CreateTicketDto) {
    return this.db.withTenantClient(async (client) => {
      const priorityMap = await this.getSetting(client, 'operations.category_priority_map', DEFAULT_CATEGORY_PRIORITY);
      const priority = priorityMap[dto.category] ?? 'MEDIUM';

      let propertyId = dto.property_id;
      let roomId = dto.room_id ?? null;
      let residentId = dto.resident_id ?? null;
      if (this.tenant.role === 'RESIDENT') {
        const ctx = await this.residentContext(client);
        if (!ctx) throw new NotFoundException('No resident record for this user');
        residentId = ctx.resident_id;
        roomId = ctx.room_id;
        propertyId = ctx.property_id ?? propertyId;
      }

      const { rows } = await client.query(
        `INSERT INTO tickets (company_id, property_id, room_id, place_id, resident_id, category, priority, status, description)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'NEW',$8) RETURNING *`,
        [this.tenant.companyId, propertyId, roomId, dto.place_id ?? null, residentId, dto.category, priority, dto.description ?? null],
      );
      const ticket = rows[0];

      await this.bus.publish(
        DomainEvent.TICKET_CREATED,
        this.tenant.companyId,
        this.actor(),
        { resident_id: residentId ?? undefined, property_id: propertyId, room_id: roomId ?? undefined },
        { ticket_id: ticket.id, category: ticket.category, priority: ticket.priority },
      );

      const pool = await this.getSetting<string[]>(client, 'operations.maintenance_pool', []);
      if (pool.length > 0) {
        const { rows: loadRows } = await client.query(
          `SELECT assigned_to, COUNT(*) AS open_count FROM tasks
            WHERE assigned_to = ANY($1::uuid[]) AND status='PENDING'
            GROUP BY assigned_to`,
          [pool],
        );
        const load = new Map(loadRows.map((r) => [r.assigned_to, Number(r.open_count)]));
        const assignee = [...pool].sort((a, b) => (load.get(a) ?? 0) - (load.get(b) ?? 0))[0];

        await client.query(`UPDATE tickets SET status='ASSIGNED' WHERE id=$1`, [ticket.id]);
        await client.query(
          `INSERT INTO tasks (company_id, type, related_entity_type, related_entity_id, assigned_to, status)
           VALUES ($1,'TICKET','ticket',$2,$3,'PENDING')`,
          [this.tenant.companyId, ticket.id, assignee],
        );

        await this.bus.publish(
          DomainEvent.TICKET_ASSIGNED,
          this.tenant.companyId,
          { user_id: null, role: 'SYSTEM' },
          { property_id: propertyId, room_id: roomId ?? undefined, resident_id: residentId ?? undefined },
          { ticket_id: ticket.id, assigned_to: assignee },
        );
        ticket.status = 'ASSIGNED';
      }

      // Avisar a los admins por correo (best-effort — no rompe la creación si falla).
      try {
        const { rows: who } = await client.query(
          `SELECT u.first_name, u.last_name FROM residents r JOIN users u ON u.id=r.user_id WHERE r.id=$1`,
          [residentId],
        );
        const residentName = who[0] ? `${who[0].first_name ?? ''} ${who[0].last_name ?? ''}`.trim() : 'Un residente';
        const catLabel = CATEGORY_ES[ticket.category] ?? ticket.category;
        const { rows: admins } = await client.query(
          `SELECT email FROM users WHERE company_id=$1 AND role IN ('ADMIN','OWNER') AND status='ACTIVE' AND deleted_at IS NULL LIMIT 5`,
          [this.tenant.companyId],
        );
        for (const a of admins) {
          if (!a.email) continue;
          await this.email.send({
            to: a.email,
            subject: `🎫 Nuevo ticket: ${catLabel}`,
            html: `<div style="font-family:-apple-system,Arial,sans-serif;max-width:520px;margin:auto;padding:20px;"><h2 style="font-size:19px;color:#1D1D1F;margin:0 0 8px;">Nuevo ticket de ${residentName}</h2><p style="font-size:14px;color:#5F7488;margin:0 0 12px;"><b>${catLabel}</b> · prioridad ${ticket.priority}</p>${ticket.description ? `<div style="background:#F5F5F7;border-radius:10px;padding:12px 14px;font-size:14px;color:#1D1D1F;">${ticket.description}</div>` : ''}<p style="font-size:13px;color:#8FA0B0;margin:16px 0 0;">Atiéndelo desde el panel de administración.</p></div>`,
          }).catch(() => undefined);
        }
      } catch (err) {
        console.error('[createTicket] aviso a admins falló:', err instanceof Error ? err.message : err);
      }

      return ticket;
    });
  }

  listTickets(status?: string, propertyId?: string, limit = 50, offset = 0, roomId?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const clauses: string[] = [];
      const params: unknown[] = [];
      params.push(this.tenant.companyId); clauses.push(`t.company_id=$${params.length}`);
      if (this.tenant.role === 'RESIDENT') {
        const ctx = await this.residentContext(client);
        params.push(ctx?.resident_id ?? null);
        clauses.push(`t.resident_id=$${params.length}`);
      } else {
        if (propertyId) { params.push(propertyId); clauses.push(`t.property_id=$${params.length}`); }
        if (roomId) { params.push(roomId); clauses.push(`t.room_id=$${params.length}`); }
      }
      if (status) { params.push(status); clauses.push(`t.status=$${params.length}`); }
      params.push(Math.min(limit, 200)); const limitIdx = params.length;
      params.push(Math.max(offset, 0)); const offsetIdx = params.length;
      const where = `WHERE ${clauses.join(' AND ')}`;
      const { rows } = await client.query(
        `SELECT t.*, p.name AS place_name, p.place_type AS place_type,
                COUNT(*) OVER() AS total_count
         FROM tickets t
         LEFT JOIN places p ON p.id = t.place_id
         ${where} ORDER BY t.created_at DESC
         LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
        params,
      );
      const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
      return { data: rows.map(({ total_count: _tc, ...t }) => t), total };
    });
  }

  async setTicketStatus(id: string, status: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(`UPDATE tickets SET status=$2 WHERE id=$1 RETURNING *`, [id, status]);
      if (!rows[0]) throw new NotFoundException('Ticket not found');
      const ticket = rows[0];

      const event = status === 'RESOLVED' ? DomainEvent.TICKET_RESOLVED : status === 'CLOSED' ? DomainEvent.TICKET_CLOSED : null;
      if (event) {
        await this.bus.publish(
          event,
          this.tenant.companyId,
          this.actor(),
          { property_id: ticket.property_id, room_id: ticket.room_id, resident_id: ticket.resident_id },
          { ticket_id: ticket.id },
        );
      }

      // Avisar al RESIDENTE cuando su ticket queda RESUELTO (best-effort).
      if (status === 'RESOLVED' && ticket.resident_id) {
        try {
          const { rows: r } = await client.query(
            `SELECT u.email, u.first_name FROM residents res JOIN users u ON u.id=res.user_id WHERE res.id=$1`,
            [ticket.resident_id],
          );
          const catLabel = CATEGORY_ES[ticket.category] ?? ticket.category;
          if (r[0]?.email) {
            await this.email.send({
              to: r[0].email,
              subject: `✅ Tu ticket fue resuelto: ${catLabel}`,
              html: `<div style="font-family:-apple-system,Arial,sans-serif;max-width:520px;margin:auto;padding:20px;"><h2 style="font-size:19px;color:#1D1D1F;margin:0 0 8px;">¡Listo, ${r[0].first_name ?? ''}!</h2><p style="font-size:14px;color:#5F7488;margin:0 0 6px;">Tu reporte de <b>${catLabel}</b> quedó resuelto.</p><p style="font-size:13px;color:#8FA0B0;margin:12px 0 0;">Si el problema continúa, abre un nuevo ticket desde el portal.</p></div>`,
            }).catch(() => undefined);
          }
        } catch (err) {
          console.error('[setTicketStatus] aviso al residente falló:', err instanceof Error ? err.message : err);
        }
      }

      return ticket;
    });
  }


  // ---------------------------------------------------------------------
  // Maintenance orders
  // ---------------------------------------------------------------------

  listMaintenanceOrders(status?: string, roomId?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const clauses: string[] = [];
      const params: unknown[] = [];
      params.push(this.tenant.companyId); clauses.push(`t.company_id=$${params.length}`);
      if (status) { params.push(status); clauses.push(`mo.status=$${params.length}`); }
      if (roomId) { params.push(roomId); clauses.push(`t.room_id=$${params.length}`); }
      const where = `WHERE ${clauses.join(' AND ')}`;
      const { rows } = await client.query(
        `SELECT mo.*, t.property_id, t.room_id, t.category, t.description AS ticket_description,
                t.priority, t.status AS ticket_status, t.place_id, p.name AS place_name
         FROM maintenance_orders mo
         JOIN tickets t ON t.id = mo.ticket_id
         LEFT JOIN places p ON p.id = t.place_id
         ${where} ORDER BY t.created_at DESC`,
        params,
      );
      return rows;
    });
  }

  async createMaintenanceOrder(ticketId: string, dto: { responsible?: string; cost?: number; scheduled_date?: string }) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO maintenance_orders (ticket_id, responsible, cost, scheduled_date, status)
         VALUES ($1,$2,$3,$4,'PENDING') RETURNING *`,
        [ticketId, dto.responsible ?? null, dto.cost ?? null, dto.scheduled_date ?? null],
      );
      return rows[0];
    });
  }

  /**
   * MaintenanceOrderCompleted -> writes an `expenses` row (category=MAINTENANCE)
   * and publishes ExpenseRecorded so coliving-finance's snapshots pick it up.
   */
  async completeMaintenanceOrder(id: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows: orderRows } = await client.query(`SELECT * FROM maintenance_orders WHERE id=$1`, [id]);
      const order = orderRows[0];
      if (!order) throw new NotFoundException('Maintenance order not found');

      const { rows: ticketRows } = await client.query(`SELECT * FROM tickets WHERE id=$1`, [order.ticket_id]);
      const ticket = ticketRows[0];

      const { rows: expenseRows } = await client.query(
        `INSERT INTO expenses (company_id, property_id, room_id, category, amount, expense_date, responsible)
         VALUES ($1,$2,$3,'MAINTENANCE',$4,CURRENT_DATE,$5) RETURNING *`,
        [this.tenant.companyId, ticket.property_id, ticket.room_id, order.cost ?? 0,
         // responsible is TEXT in maintenance_orders but UUID FK in expenses — only use it if it's a valid UUID
         /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(order.responsible ?? '')
           ? order.responsible
           : this.tenant.userId],
      );

      const { rows } = await client.query(
        `UPDATE maintenance_orders SET status='COMPLETED', expense_id=$2 WHERE id=$1 RETURNING *`,
        [id, expenseRows[0].id],
      );

      await client.query(`UPDATE tickets SET status='RESOLVED' WHERE id=$1`, [order.ticket_id]);

      await this.bus.publish(
        DomainEvent.MAINTENANCE_ORDER_COMPLETED,
        this.tenant.companyId,
        this.actor(),
        { property_id: ticket.property_id, room_id: ticket.room_id },
        { maintenance_order_id: id, ticket_id: order.ticket_id, expense_id: expenseRows[0].id },
      );
      await this.bus.publish(
        DomainEvent.EXPENSE_RECORDED,
        this.tenant.companyId,
        this.actor(),
        { property_id: ticket.property_id, room_id: ticket.room_id },
        { expense_id: expenseRows[0].id, category: 'MAINTENANCE', amount: expenseRows[0].amount, expense_date: expenseRows[0].expense_date },
      );
      await this.bus.publish(
        DomainEvent.TICKET_RESOLVED,
        this.tenant.companyId,
        this.actor(),
        { property_id: ticket.property_id, room_id: ticket.room_id, resident_id: ticket.resident_id },
        { ticket_id: order.ticket_id },
      );

      return rows[0];
    });
  }
}
