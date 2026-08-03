import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { DomainEvent } from '../../common/events/domain-events';

interface CreatePropertyDto {
  name: string;
  address?: string; city?: string; state?: string; zip_code?: string; country?: string;
}

interface CreateRoomDto {
  property_id: string;
  name: string;
  monthly_rent: number;
  deposit_amount: number;
  description?: string; sqm?: number; capacity?: number;
}

interface CreateSharedResourceDto {
  property_id: string;
  name: string;
  type: string;
  premium_windows?: unknown;
}

interface CreatePlaceDto {
  property_id: string;
  place_type: 'FACILITY' | 'COMMON_AREA' | 'OUTDOOR_AREA' | 'INFRASTRUCTURE_ZONE';
  name: string;
  description?: string; sqm?: number;
}

interface CreateInventoryItemDto {
  category: string;
  name: string;
  condition?: string;
  quantity?: number;
  notes?: string;
  added_at?: string;
}

interface CreateRoomEventDto {
  event_type: string;
  description: string;
  event_date?: string;
  cost?: number;
}

@Injectable()
export class PropertyService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
    private readonly bus: DomainEventBus,
  ) {}

  getCompany() {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(`SELECT * FROM companies WHERE id=$1`, [this.tenant.companyId]);
      return rows[0];
    });
  }

  createProperty(dto: CreatePropertyDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO properties (company_id, name, address, city, state, zip_code, country)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [this.tenant.companyId, dto.name, dto.address ?? null, dto.city ?? null, dto.state ?? null, dto.zip_code ?? null, dto.country ?? null],
      );
      return rows[0];
    });
  }

  listProperties() {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(`
        SELECT p.*,
               COUNT(r.id)::int                                        AS room_count,
               COUNT(CASE WHEN r.status = 'OCCUPIED' THEN 1 END)::int AS occupied_count
          FROM properties p
          LEFT JOIN rooms r ON r.property_id = p.id AND r.deleted_at IS NULL
         WHERE p.company_id = $1 AND p.deleted_at IS NULL
         GROUP BY p.id
         ORDER BY p.name`,
        [this.tenant.companyId],
      );
      return rows;
    });
  }

  async getProperty(id: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(`SELECT * FROM properties WHERE id=$1`, [id]);
      if (!rows[0]) throw new NotFoundException('Property not found');
      return rows[0];
    });
  }

  updateProperty(id: string, dto: Partial<CreatePropertyDto> & { status?: string; photo_url?: string }) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE properties SET
           name=COALESCE($2,name), address=COALESCE($3,address), city=COALESCE($4,city),
           state=COALESCE($5,state), zip_code=COALESCE($6,zip_code), country=COALESCE($7,country),
           status=COALESCE($8,status), photo_url=COALESCE($9,photo_url)
         WHERE id=$1 RETURNING *`,
        [id, dto.name ?? null, dto.address ?? null, dto.city ?? null, dto.state ?? null, dto.zip_code ?? null, dto.country ?? null, dto.status ?? null, dto.photo_url ?? null],
      );
      if (!rows[0]) throw new NotFoundException('Property not found');
      return rows[0];
    });
  }

  createRoom(dto: CreateRoomDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO rooms (company_id, property_id, name, monthly_rent, deposit_amount, description, sqm, capacity)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [this.tenant.companyId, dto.property_id, dto.name, dto.monthly_rent, dto.deposit_amount, dto.description ?? null, dto.sqm ?? null, dto.capacity ?? null],
      );
      return rows[0];
    });
  }

  listRooms(propertyId?: string, status?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [this.tenant.companyId];
      const conditions = ['company_id=$1', 'deleted_at IS NULL'];
      if (propertyId) { params.push(propertyId); conditions.push(`property_id=$${params.length}`); }
      if (status) { params.push(status); conditions.push(`status=$${params.length}`); }
      const { rows } = await client.query(`SELECT * FROM rooms WHERE ${conditions.join(' AND ')} ORDER BY name`, params);
      return rows;
    });
  }

  async getRoom(id: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(`SELECT * FROM rooms WHERE id=$1`, [id]);
      if (!rows[0]) throw new NotFoundException('Room not found');
      return rows[0];
    });
  }

  updateRoom(id: string, dto: Partial<CreateRoomDto> & { status?: string; photo_url?: string }) {
    return this.db.withTenantClient(async (client) => {
      // Capturamos el estado previo para detectar la transición hacia AVAILABLE.
      const { rows: prev } = await client.query(`SELECT status FROM rooms WHERE id=$1`, [id]);
      const previousStatus = prev[0]?.status as string | undefined;

      const { rows } = await client.query(
        `UPDATE rooms SET
           name=COALESCE($2,name), monthly_rent=COALESCE($3,monthly_rent), deposit_amount=COALESCE($4,deposit_amount),
           description=COALESCE($5,description), sqm=COALESCE($6,sqm), capacity=COALESCE($7,capacity),
           status=COALESCE($8,status), photo_url=COALESCE($9,photo_url)
         WHERE id=$1 RETURNING *`,
        [id, dto.name ?? null, dto.monthly_rent ?? null, dto.deposit_amount ?? null, dto.description ?? null, dto.sqm ?? null, dto.capacity ?? null, dto.status ?? null, dto.photo_url ?? null],
      );
      if (!rows[0]) throw new NotFoundException('Room not found');
      const room = rows[0];

      // Falla #1: al publicar una habitación al mercado (→ AVAILABLE) hay que
      // avisar. Emitimos VACANCY_AVAILABLE, que dispara el recontacto de la
      // waitlist + invitación de candidatos (VacancyListeners.onVacancyAvailable).
      const becameAvailable = dto.status === 'AVAILABLE' && previousStatus !== 'AVAILABLE';
      if (becameAvailable) {
        // Reutiliza una vacancy OPEN existente para la habitación o crea una nueva.
        const { rows: openVac } = await client.query(
          `SELECT id FROM vacancies WHERE room_id=$1 AND status='OPEN' ORDER BY created_at DESC LIMIT 1`,
          [id],
        );
        let vacancyId: string;
        if (openVac[0]) {
          vacancyId = openVac[0].id;
          await client.query(`UPDATE vacancies SET type='AVAILABLE', available_date=CURRENT_DATE WHERE id=$1`, [vacancyId]);
        } else {
          const { rows: vac } = await client.query(
            `INSERT INTO vacancies (company_id, room_id, property_id, type, available_date, reason, status)
             VALUES ($1,$2,$3,'AVAILABLE',CURRENT_DATE,'MANUAL','OPEN') RETURNING id`,
            [this.tenant.companyId, id, room.property_id],
          );
          vacancyId = vac[0].id;
        }
        await this.bus.publish(
          DomainEvent.VACANCY_AVAILABLE,
          this.tenant.companyId,
          { user_id: this.tenant.userId ?? null, role: this.tenant.role ?? 'ADMIN' },
          { room_id: id, property_id: room.property_id },
          { vacancy_id: vacancyId },
        );
      }

      return room;
    });
  }

  createSharedResource(dto: CreateSharedResourceDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO shared_resources (company_id, property_id, name, type, premium_windows)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        [this.tenant.companyId, dto.property_id, dto.name, dto.type, dto.premium_windows ?? null],
      );
      return rows[0];
    });
  }

  listSharedResources(propertyId?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [this.tenant.companyId];
      const conditions = ['company_id=$1'];
      if (propertyId) { params.push(propertyId); conditions.push(`property_id=$${params.length}`); }
      const { rows } = await client.query(`SELECT * FROM shared_resources WHERE ${conditions.join(' AND ')} ORDER BY name`, params);
      return rows;
    });
  }

  createExclusiveResource(roomId: string, type: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO exclusive_resources (room_id, type) VALUES ($1,$2) RETURNING *`,
        [roomId, type],
      );
      return rows[0];
    });
  }

  listExclusiveResources(roomId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(`SELECT * FROM exclusive_resources WHERE room_id=$1`, [roomId]);
      return rows;
    });
  }

  createPlace(dto: CreatePlaceDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO places (company_id, property_id, place_type, name, description, sqm)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [this.tenant.companyId, dto.property_id, dto.place_type, dto.name, dto.description ?? null, dto.sqm ?? null],
      );
      return rows[0];
    });
  }

  listPlaces(propertyId?: string, placeType?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [this.tenant.companyId];
      const conditions = ['company_id=$1', 'deleted_at IS NULL'];
      if (propertyId) { params.push(propertyId); conditions.push(`property_id=$${params.length}`); }
      if (placeType) { params.push(placeType); conditions.push(`place_type=$${params.length}`); }
      const { rows } = await client.query(`SELECT * FROM places WHERE ${conditions.join(' AND ')} ORDER BY name`, params);
      return rows;
    });
  }

  // ─── Room history ─────────────────────────────────────────────────────────────

  getRoomHistory(roomId: string) {
    return this.db.withTenantReadClient(async (client) => {
      // All contracts for this room ordered by start_date
      const { rows: contracts } = await client.query(
        `SELECT c.id, c.contract_number, c.status, c.start_date, c.end_date, c.monthly_rent, c.deposit_amount,
                c.resident_id, r.user_id,
                u.first_name, u.last_name
           FROM contracts c
           JOIN residents r ON r.id = c.resident_id
           JOIN users u ON u.id = r.user_id
          WHERE c.room_id = $1
          ORDER BY c.start_date DESC`,
        [roomId],
      );

      // Revenue: sum of confirmed payments linked to these contracts, grouped by year+month
      const contractIds = contracts.map(c => c.id);
      let totalRevenue = 0;
      let revenueByYear: Record<string, number> = {};
      let revenueByMonth: { year: number; month: number; amount: number; contract_id: string }[] = [];
      if (contractIds.length > 0) {
        const { rows: byYear } = await client.query(
          `SELECT EXTRACT(YEAR FROM payment_date)::int AS yr, SUM(amount) AS total
             FROM payments
            WHERE contract_id = ANY($1::uuid[]) AND status NOT IN ('CANCELLED','REVERSED')
            GROUP BY yr ORDER BY yr`,
          [contractIds],
        );
        for (const p of byYear) {
          totalRevenue += Number(p.total);
          revenueByYear[String(p.yr)] = Number(p.total);
        }
        const { rows: byMonth } = await client.query(
          `SELECT EXTRACT(YEAR FROM payment_date)::int AS yr,
                  EXTRACT(MONTH FROM payment_date)::int AS mo,
                  SUM(amount) AS total, contract_id
             FROM payments
            WHERE contract_id = ANY($1::uuid[]) AND status NOT IN ('CANCELLED','REVERSED')
            GROUP BY yr, mo, contract_id ORDER BY yr, mo`,
          [contractIds],
        );
        revenueByMonth = byMonth.map(p => ({
          year: p.yr, month: p.mo, amount: Number(p.total), contract_id: p.contract_id,
        }));
      }

      // Occupancy stats
      const totalMonthsOccupied = contracts.reduce((sum, c) => {
        const start = new Date(c.start_date);
        const end = c.end_date ? new Date(c.end_date) : new Date();
        const months = Math.max(0, (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth());
        return sum + months;
      }, 0);

      return {
        contracts,
        totalRevenue,
        revenueByYear,
        revenueByMonth,
        totalMonthsOccupied,
        totalContracts: contracts.length,
      };
    });
  }

  // ─── Room inventory ────────────────────────────────────────────────────────────

  listInventory(roomId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT * FROM room_inventory WHERE room_id=$1 AND deleted_at IS NULL ORDER BY category, name`,
        [roomId],
      );
      return rows;
    });
  }

  addInventoryItem(roomId: string, dto: CreateInventoryItemDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO room_inventory (company_id, room_id, category, name, condition, quantity, notes, added_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [this.tenant.companyId, roomId, dto.category, dto.name,
         dto.condition ?? 'GOOD', dto.quantity ?? 1, dto.notes ?? null,
         dto.added_at ?? new Date().toISOString().slice(0, 10)],
      );
      return rows[0];
    });
  }

  updateInventoryItem(roomId: string, itemId: string, dto: Partial<CreateInventoryItemDto>) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE room_inventory SET
           name=COALESCE($3,name), condition=COALESCE($4,condition),
           quantity=COALESCE($5,quantity), notes=COALESCE($6,notes), updated_at=NOW()
         WHERE id=$1 AND room_id=$2 AND deleted_at IS NULL RETURNING *`,
        [itemId, roomId, dto.name ?? null, dto.condition ?? null, dto.quantity ?? null, dto.notes ?? null],
      );
      if (!rows[0]) throw new NotFoundException('Inventory item not found');
      return rows[0];
    });
  }

  deleteInventoryItem(roomId: string, itemId: string) {
    return this.db.withTenantClient(async (client) => {
      await client.query(
        `UPDATE room_inventory SET deleted_at=NOW() WHERE id=$1 AND room_id=$2`,
        [itemId, roomId],
      );
      return { ok: true };
    });
  }

  // ─── Room events ───────────────────────────────────────────────────────────────

  listRoomEvents(roomId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT * FROM room_events WHERE room_id=$1 ORDER BY event_date DESC, created_at DESC`,
        [roomId],
      );
      return rows;
    });
  }

  addRoomEvent(roomId: string, dto: CreateRoomEventDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO room_events (company_id, room_id, event_type, description, event_date, cost)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [this.tenant.companyId, roomId, dto.event_type, dto.description,
         dto.event_date ?? new Date().toISOString().slice(0, 10), dto.cost ?? null],
      );
      return rows[0];
    });
  }

  deleteRoomEvent(roomId: string, eventId: string) {
    return this.db.withTenantClient(async (client) => {
      await client.query(`DELETE FROM room_events WHERE id=$1 AND room_id=$2`, [eventId, roomId]);
      return { ok: true };
    });
  }

  getPropertyAnalytics(propertyId: string) {
    return this.db.withTenantReadClient(async (client) => {
      // Revenue by month: confirmed payments on contracts linked to this property
      const { rows: revRows } = await client.query(
        `SELECT EXTRACT(YEAR FROM p.payment_date)::int  AS yr,
                EXTRACT(MONTH FROM p.payment_date)::int AS mo,
                SUM(p.amount)::float                    AS revenue
           FROM payments p
           JOIN contracts c ON c.id = p.contract_id
          WHERE c.property_id = $1
            AND p.status NOT IN ('CANCELLED','REVERSED')
          GROUP BY yr, mo ORDER BY yr, mo`,
        [propertyId],
      );

      // Expenses by month
      const { rows: expRows } = await client.query(
        `SELECT EXTRACT(YEAR FROM expense_date)::int  AS yr,
                EXTRACT(MONTH FROM expense_date)::int AS mo,
                SUM(amount)::float                    AS expenses
           FROM expenses
          WHERE property_id = $1
          GROUP BY yr, mo ORDER BY yr, mo`,
        [propertyId],
      );

      // MRR from active contracts
      const { rows: mrrRows } = await client.query(
        `SELECT COALESCE(SUM(c.monthly_rent),0)::float AS mrr
           FROM contracts c
          WHERE c.property_id = $1 AND c.status = 'ACTIVE'`,
        [propertyId],
      );

      // Total rooms (for occupancy calc)
      const { rows: roomRows } = await client.query(
        `SELECT COUNT(*)::int AS total FROM rooms WHERE property_id=$1 AND deleted_at IS NULL`,
        [propertyId],
      );

      // Occupancy snapshot by month: active contracts whose range covers that month
      const { rows: occRows } = await client.query(
        `WITH months AS (
           SELECT generate_series(
             DATE_TRUNC('month', MIN(start_date)),
             DATE_TRUNC('month', CURRENT_DATE),
             '1 month'::interval
           ) AS mo FROM contracts WHERE property_id=$1
         )
         SELECT EXTRACT(YEAR FROM mo)::int  AS yr,
                EXTRACT(MONTH FROM mo)::int AS mo_num,
                COUNT(DISTINCT c.room_id)::int AS occupied
           FROM months
           LEFT JOIN contracts c ON c.property_id=$1
                 AND c.status IN ('ACTIVE','FINISHED','RENEWED')
                 AND c.start_date <= (mo + interval '1 month - 1 day')
                 AND (c.end_date >= mo OR c.end_date IS NULL)
          GROUP BY mo ORDER BY mo`,
        [propertyId],
      );

      // First contract date
      const { rows: firstRows } = await client.query(
        `SELECT MIN(start_date)::text AS first_date FROM contracts WHERE property_id=$1`,
        [propertyId],
      );

      // Merge into a unified monthly map
      const totalRooms = (roomRows[0]?.total as number) ?? 1;
      const map = new Map<string, { yr: number; mo: number; revenue: number; expenses: number; occupied: number }>();

      for (const r of revRows) {
        const k = `${r.yr as number}-${r.mo as number}`;
        const e = map.get(k) ?? { yr: r.yr as number, mo: r.mo as number, revenue: 0, expenses: 0, occupied: 0 };
        e.revenue += r.revenue as number;
        map.set(k, e);
      }
      for (const r of expRows) {
        const k = `${r.yr as number}-${r.mo as number}`;
        const e = map.get(k) ?? { yr: r.yr as number, mo: r.mo as number, revenue: 0, expenses: 0, occupied: 0 };
        e.expenses += r.expenses as number;
        map.set(k, e);
      }
      for (const r of occRows) {
        const k = `${r.yr as number}-${r.mo_num as number}`;
        const e = map.get(k) ?? { yr: r.yr as number, mo: r.mo_num as number, revenue: 0, expenses: 0, occupied: 0 };
        e.occupied = r.occupied as number;
        map.set(k, e);
      }

      const byMonth = Array.from(map.values())
        .sort((a, b) => a.yr !== b.yr ? a.yr - b.yr : a.mo - b.mo)
        .map(m => ({ ...m, net: m.revenue - m.expenses, occupancyPct: totalRooms > 0 ? Math.round((m.occupied / totalRooms) * 100) : 0 }));

      // Aggregate by year
      const yearMap = new Map<number, { revenue: number; expenses: number; totalOcc: number; months: number }>();
      for (const m of byMonth) {
        const y = yearMap.get(m.yr) ?? { revenue: 0, expenses: 0, totalOcc: 0, months: 0 };
        y.revenue += m.revenue;
        y.expenses += m.expenses;
        y.totalOcc += m.occupancyPct;
        y.months += 1;
        yearMap.set(m.yr, y);
      }
      const byYear = Array.from(yearMap.entries())
        .sort(([a], [b]) => a - b)
        .map(([yr, d]) => ({
          year: yr,
          revenue: d.revenue,
          expenses: d.expenses,
          net: d.revenue - d.expenses,
          occupancyAvg: d.months > 0 ? Math.round(d.totalOcc / d.months) : 0,
        }));

      const totalRevenue = byYear.reduce((s, y) => s + y.revenue, 0);
      const totalExpenses = byYear.reduce((s, y) => s + y.expenses, 0);

      return {
        totalRevenue,
        totalExpenses,
        netIncome: totalRevenue - totalExpenses,
        mrr: (mrrRows[0]?.mrr as number) ?? 0,
        firstContractDate: (firstRows[0]?.first_date as string) ?? null,
        totalRooms,
        byMonth,
        byYear,
      };
    });
  }

  getMonthDetail(propertyId: string, yr: number, mo: number) {
    return this.db.withTenantReadClient(async (client) => {
      const moStart = `${yr}-${String(mo).padStart(2, '0')}-01`;
      const moEnd   = `${yr}-${String(mo).padStart(2, '0')}-${new Date(yr, mo, 0).getDate()}`;

      // 1. Payments received this month for this property
      const { rows: payments } = await client.query(
        `SELECT p.id, p.amount, p.payment_date, p.status, p.method,
                c.contract_number, c.monthly_rent,
                r.name AS room_name,
                u.first_name, u.last_name
           FROM payments p
           JOIN contracts c ON c.id = p.contract_id
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = c.resident_id
           JOIN users u ON u.id = res.user_id
          WHERE c.property_id = $1
            AND p.payment_date BETWEEN $2 AND $3
            AND p.status NOT IN ('CANCELLED','REVERSED')
          ORDER BY r.name, p.payment_date`,
        [propertyId, moStart, moEnd],
      );

      // 2. Expenses this month
      const { rows: expenses } = await client.query(
        `SELECT id, vendor, amount, category, expense_date
           FROM expenses
          WHERE property_id = $1
            AND expense_date BETWEEN $2 AND $3
          ORDER BY expense_date`,
        [propertyId, moStart, moEnd],
      );

      // 3. Occupied rooms this month (contracts covering any day in this month)
      const { rows: occupancy } = await client.query(
        `SELECT c.id AS contract_id, r.name AS room_name, c.contract_number, c.status,
                c.start_date, c.end_date, c.monthly_rent,
                c.resident_id, u.first_name, u.last_name
           FROM contracts c
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = c.resident_id
           JOIN users u ON u.id = res.user_id
          WHERE c.property_id = $1
            AND c.start_date <= $3
            AND (c.end_date >= $2 OR c.end_date IS NULL)
            AND c.status IN ('ACTIVE','FINISHED','RENEWED')
          ORDER BY r.name`,
        [propertyId, moStart, moEnd],
      );

      // 4. Tickets created or active this month
      const { rows: tickets } = await client.query(
        `SELECT t.id, t.description AS title, t.category, t.status, t.priority, t.created_at,
                r.name AS room_name
           FROM tickets t
           LEFT JOIN rooms r ON r.id = t.room_id
          WHERE t.property_id = $1
            AND t.created_at::date BETWEEN $2 AND $3
          ORDER BY t.created_at DESC`,
        [propertyId, moStart, moEnd],
      );

      return {
        yr, mo,
        payments: payments.map(p => ({
          id: p.id as string,
          amount: Number(p.amount),
          payment_date: (p.payment_date as Date).toISOString().slice(0, 10),
          status: p.status as string,
          method: p.method as string,
          contract_number: p.contract_number as string,
          room_name: p.room_name as string,
          resident: `${p.first_name as string} ${p.last_name as string}`.trim(),
        })),
        expenses: expenses.map(e => ({
          id: e.id as string,
          vendor: (e.vendor as string | null) ?? '',
          amount: Number(e.amount),
          category: e.category as string,
          expense_date: (e.expense_date as Date).toISOString().slice(0, 10),
        })),
        occupancy: occupancy.map(o => ({
          contract_id: o.contract_id as string,
          resident_id: o.resident_id as string,
          room_name: o.room_name as string,
          contract_number: o.contract_number as string,
          status: o.status as string,
          start_date: (o.start_date as Date).toISOString().slice(0, 10),
          end_date: o.end_date ? (o.end_date as Date).toISOString().slice(0, 10) : null,
          monthly_rent: Number(o.monthly_rent),
          resident: `${o.first_name as string} ${o.last_name as string}`.trim(),
        })),
        tickets: tickets.map(t => ({
          id: t.id as string,
          title: t.title as string,
          category: t.category as string,
          status: t.status as string,
          priority: t.priority as string,
          created_at: (t.created_at as Date).toISOString().slice(0, 10),
          room_name: (t.room_name as string | null) ?? '—',
        })),
      };
    });
  }

  createHistoricalContract(
    roomId: string,
    dto: { first_name: string; last_name: string; start_date: string; end_date: string; monthly_rent: number },
  ) {
    return this.db.withTenantClient(async (client) => {
      // Get room → property_id
      const { rows: roomRows } = await client.query(
        `SELECT id, property_id FROM rooms WHERE id=$1 AND company_id=$2`, [roomId, this.tenant.companyId],
      );
      if (!roomRows[0]) throw new Error('Room not found');
      const propertyId = roomRows[0].property_id as string;

      // Find user+resident together — match on full name concat or first name only
      let residentId: string;
      const fullName = `${dto.first_name.trim()} ${dto.last_name.trim()}`.trim();
      const { rows: existing } = await client.query(
        `SELECT u.id AS user_id, r.id AS resident_id
           FROM users u JOIN residents r ON r.user_id=u.id AND r.company_id=$1
          WHERE u.company_id=$1
            AND lower(trim(coalesce(u.first_name,'') || ' ' || coalesce(u.last_name,''))) = lower($2)
          LIMIT 1`,
        [this.tenant.companyId, fullName],
      );
      if (existing[0]) {
        residentId = existing[0].resident_id as string;
      } else {
        const { rows: newUser } = await client.query(
          `INSERT INTO users (company_id, role, first_name, last_name, status) VALUES ($1,'RESIDENT',$2,$3,'INACTIVE') RETURNING id`,
          [this.tenant.companyId, dto.first_name.trim(), dto.last_name.trim()],
        );
        const { rows: newRes } = await client.query(
          `INSERT INTO residents (user_id, company_id, status) VALUES ($1,$2,'EGRESSED') RETURNING id`,
          [newUser[0].id, this.tenant.companyId],
        );
        residentId = newRes[0].id as string;
      }

      // Contract number — same sequence used by leasing.service
      const { rows: seqRows } = await client.query(`SELECT nextval('contract_seq')::text AS n`);
      const contractNumber = `C-${seqRows[0].n as string}`;

      // Create contract as COMPLETED
      const { rows: cRows } = await client.query(
        `INSERT INTO contracts (company_id, contract_number, resident_id, room_id, property_id,
          start_date, end_date, monthly_rent, deposit_amount, status, signed_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'FINISHED',NOW()) RETURNING *`,
        [this.tenant.companyId, contractNumber, residentId, roomId, propertyId,
         dto.start_date, dto.end_date, dto.monthly_rent, dto.monthly_rent],
      );
      const contract = cRows[0] as Record<string, unknown>;

      // Generate monthly CONFIRMED payments for all months in range
      const start = new Date(dto.start_date + 'T00:00:00');
      const end   = new Date(dto.end_date   + 'T00:00:00');
      let d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
      while (d <= end) {
        await client.query(
          `INSERT INTO payments (company_id, contract_id, resident_id, amount, payment_date, method, status, confirmed_at)
           VALUES ($1,$2,$3,$4,$5,'TRANSFER','CONFIRMED',NOW())`,
          [this.tenant.companyId, contract.id, residentId, dto.monthly_rent, d.toISOString().slice(0, 10)],
        );
        d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
      }

      return contract;
    });
  }

  deleteRoomContract(roomId: string, contractId: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `SELECT id FROM contracts WHERE id=$1 AND room_id=$2 AND company_id=$3`,
        [contractId, roomId, this.tenant.companyId],
      );
      if (!rows[0]) throw new NotFoundException('Contract not found');

      await client.query(`DELETE FROM strikes             WHERE contract_id=$1`, [contractId]);
      await client.query(`DELETE FROM penalties           WHERE contract_id=$1`, [contractId]);
      await client.query(`DELETE FROM deposits            WHERE contract_id=$1`, [contractId]);
      await client.query(`DELETE FROM incomes             WHERE contract_id=$1`, [contractId]);
      await client.query(`DELETE FROM payment_obligations WHERE contract_id=$1`, [contractId]);
      await client.query(`DELETE FROM payments            WHERE contract_id=$1`, [contractId]);
      await client.query(`DELETE FROM check_ins           WHERE contract_id=$1`, [contractId]);
      await client.query(`DELETE FROM check_outs          WHERE contract_id=$1`, [contractId]);
      await client.query(`DELETE FROM renewal_processes   WHERE contract_id=$1 OR new_contract_id=$1`, [contractId]);
      await client.query(`DELETE FROM contracts           WHERE id=$1`, [contractId]);

      return { ok: true };
    });
  }
}
