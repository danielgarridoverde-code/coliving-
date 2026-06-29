"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PropertyService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
let PropertyService = class PropertyService {
    constructor(db, tenant) {
        this.db = db;
        this.tenant = tenant;
    }
    getCompany() {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM companies WHERE id=$1`, [this.tenant.companyId]);
            return rows[0];
        });
    }
    createProperty(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO properties (company_id, name, address, city, state, zip_code, country)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`, [this.tenant.companyId, dto.name, dto.address ?? null, dto.city ?? null, dto.state ?? null, dto.zip_code ?? null, dto.country ?? null]);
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
         ORDER BY p.name`, [this.tenant.companyId]);
            return rows;
        });
    }
    async getProperty(id) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM properties WHERE id=$1`, [id]);
            if (!rows[0])
                throw new common_1.NotFoundException('Property not found');
            return rows[0];
        });
    }
    updateProperty(id, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE properties SET
           name=COALESCE($2,name), address=COALESCE($3,address), city=COALESCE($4,city),
           state=COALESCE($5,state), zip_code=COALESCE($6,zip_code), country=COALESCE($7,country),
           status=COALESCE($8,status)
         WHERE id=$1 RETURNING *`, [id, dto.name ?? null, dto.address ?? null, dto.city ?? null, dto.state ?? null, dto.zip_code ?? null, dto.country ?? null, dto.status ?? null]);
            if (!rows[0])
                throw new common_1.NotFoundException('Property not found');
            return rows[0];
        });
    }
    createRoom(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO rooms (company_id, property_id, name, monthly_rent, deposit_amount, description, sqm, capacity)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, [this.tenant.companyId, dto.property_id, dto.name, dto.monthly_rent, dto.deposit_amount, dto.description ?? null, dto.sqm ?? null, dto.capacity ?? null]);
            return rows[0];
        });
    }
    listRooms(propertyId, status) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [this.tenant.companyId];
            const conditions = ['company_id=$1', 'deleted_at IS NULL'];
            if (propertyId) {
                params.push(propertyId);
                conditions.push(`property_id=$${params.length}`);
            }
            if (status) {
                params.push(status);
                conditions.push(`status=$${params.length}`);
            }
            const { rows } = await client.query(`SELECT * FROM rooms WHERE ${conditions.join(' AND ')} ORDER BY name`, params);
            return rows;
        });
    }
    async getRoom(id) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM rooms WHERE id=$1`, [id]);
            if (!rows[0])
                throw new common_1.NotFoundException('Room not found');
            return rows[0];
        });
    }
    updateRoom(id, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE rooms SET
           name=COALESCE($2,name), monthly_rent=COALESCE($3,monthly_rent), deposit_amount=COALESCE($4,deposit_amount),
           description=COALESCE($5,description), sqm=COALESCE($6,sqm), capacity=COALESCE($7,capacity), status=COALESCE($8,status)
         WHERE id=$1 RETURNING *`, [id, dto.name ?? null, dto.monthly_rent ?? null, dto.deposit_amount ?? null, dto.description ?? null, dto.sqm ?? null, dto.capacity ?? null, dto.status ?? null]);
            if (!rows[0])
                throw new common_1.NotFoundException('Room not found');
            return rows[0];
        });
    }
    createSharedResource(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO shared_resources (company_id, property_id, name, type, premium_windows)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`, [this.tenant.companyId, dto.property_id, dto.name, dto.type, dto.premium_windows ?? null]);
            return rows[0];
        });
    }
    listSharedResources(propertyId) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [this.tenant.companyId];
            const conditions = ['company_id=$1'];
            if (propertyId) {
                params.push(propertyId);
                conditions.push(`property_id=$${params.length}`);
            }
            const { rows } = await client.query(`SELECT * FROM shared_resources WHERE ${conditions.join(' AND ')} ORDER BY name`, params);
            return rows;
        });
    }
    createExclusiveResource(roomId, type) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO exclusive_resources (room_id, type) VALUES ($1,$2) RETURNING *`, [roomId, type]);
            return rows[0];
        });
    }
    listExclusiveResources(roomId) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM exclusive_resources WHERE room_id=$1`, [roomId]);
            return rows;
        });
    }
    createPlace(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO places (company_id, property_id, place_type, name, description, sqm)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`, [this.tenant.companyId, dto.property_id, dto.place_type, dto.name, dto.description ?? null, dto.sqm ?? null]);
            return rows[0];
        });
    }
    listPlaces(propertyId, placeType) {
        return this.db.withTenantReadClient(async (client) => {
            const params = [this.tenant.companyId];
            const conditions = ['company_id=$1', 'deleted_at IS NULL'];
            if (propertyId) {
                params.push(propertyId);
                conditions.push(`property_id=$${params.length}`);
            }
            if (placeType) {
                params.push(placeType);
                conditions.push(`place_type=$${params.length}`);
            }
            const { rows } = await client.query(`SELECT * FROM places WHERE ${conditions.join(' AND ')} ORDER BY name`, params);
            return rows;
        });
    }
    // ─── Room history ─────────────────────────────────────────────────────────────
    getRoomHistory(roomId) {
        return this.db.withTenantReadClient(async (client) => {
            // All contracts for this room ordered by start_date
            const { rows: contracts } = await client.query(`SELECT c.id, c.contract_number, c.status, c.start_date, c.end_date, c.monthly_rent, c.deposit_amount,
                u.first_name, u.last_name
           FROM contracts c
           JOIN residents r ON r.id = c.resident_id
           JOIN users u ON u.id = r.user_id
          WHERE c.room_id = $1
          ORDER BY c.start_date DESC`, [roomId]);
            // Revenue: sum of confirmed payments linked to these contracts, grouped by year+month
            const contractIds = contracts.map(c => c.id);
            let totalRevenue = 0;
            let revenueByYear = {};
            let revenueByMonth = [];
            if (contractIds.length > 0) {
                const { rows: byYear } = await client.query(`SELECT EXTRACT(YEAR FROM payment_date)::int AS yr, SUM(amount) AS total
             FROM payments
            WHERE contract_id = ANY($1::uuid[]) AND status NOT IN ('CANCELLED','REVERSED')
            GROUP BY yr ORDER BY yr`, [contractIds]);
                for (const p of byYear) {
                    totalRevenue += Number(p.total);
                    revenueByYear[String(p.yr)] = Number(p.total);
                }
                const { rows: byMonth } = await client.query(`SELECT EXTRACT(YEAR FROM payment_date)::int AS yr,
                  EXTRACT(MONTH FROM payment_date)::int AS mo,
                  SUM(amount) AS total, contract_id
             FROM payments
            WHERE contract_id = ANY($1::uuid[]) AND status NOT IN ('CANCELLED','REVERSED')
            GROUP BY yr, mo, contract_id ORDER BY yr, mo`, [contractIds]);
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
    listInventory(roomId) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM room_inventory WHERE room_id=$1 AND deleted_at IS NULL ORDER BY category, name`, [roomId]);
            return rows;
        });
    }
    addInventoryItem(roomId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO room_inventory (company_id, room_id, category, name, condition, quantity, notes, added_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`, [this.tenant.companyId, roomId, dto.category, dto.name,
                dto.condition ?? 'GOOD', dto.quantity ?? 1, dto.notes ?? null,
                dto.added_at ?? new Date().toISOString().slice(0, 10)]);
            return rows[0];
        });
    }
    updateInventoryItem(roomId, itemId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`UPDATE room_inventory SET
           name=COALESCE($3,name), condition=COALESCE($4,condition),
           quantity=COALESCE($5,quantity), notes=COALESCE($6,notes), updated_at=NOW()
         WHERE id=$1 AND room_id=$2 AND deleted_at IS NULL RETURNING *`, [itemId, roomId, dto.name ?? null, dto.condition ?? null, dto.quantity ?? null, dto.notes ?? null]);
            if (!rows[0])
                throw new common_1.NotFoundException('Inventory item not found');
            return rows[0];
        });
    }
    deleteInventoryItem(roomId, itemId) {
        return this.db.withTenantClient(async (client) => {
            await client.query(`UPDATE room_inventory SET deleted_at=NOW() WHERE id=$1 AND room_id=$2`, [itemId, roomId]);
            return { ok: true };
        });
    }
    // ─── Room events ───────────────────────────────────────────────────────────────
    listRoomEvents(roomId) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM room_events WHERE room_id=$1 ORDER BY event_date DESC, created_at DESC`, [roomId]);
            return rows;
        });
    }
    addRoomEvent(roomId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`INSERT INTO room_events (company_id, room_id, event_type, description, event_date, cost)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`, [this.tenant.companyId, roomId, dto.event_type, dto.description,
                dto.event_date ?? new Date().toISOString().slice(0, 10), dto.cost ?? null]);
            return rows[0];
        });
    }
    deleteRoomEvent(roomId, eventId) {
        return this.db.withTenantClient(async (client) => {
            await client.query(`DELETE FROM room_events WHERE id=$1 AND room_id=$2`, [eventId, roomId]);
            return { ok: true };
        });
    }
    getPropertyAnalytics(propertyId) {
        return this.db.withTenantReadClient(async (client) => {
            // Revenue by month: confirmed payments on contracts linked to this property
            const { rows: revRows } = await client.query(`SELECT EXTRACT(YEAR FROM p.payment_date)::int  AS yr,
                EXTRACT(MONTH FROM p.payment_date)::int AS mo,
                SUM(p.amount)::float                    AS revenue
           FROM payments p
           JOIN contracts c ON c.id = p.contract_id
          WHERE c.property_id = $1
            AND p.status NOT IN ('CANCELLED','REVERSED')
          GROUP BY yr, mo ORDER BY yr, mo`, [propertyId]);
            // Expenses by month
            const { rows: expRows } = await client.query(`SELECT EXTRACT(YEAR FROM expense_date)::int  AS yr,
                EXTRACT(MONTH FROM expense_date)::int AS mo,
                SUM(amount)::float                    AS expenses
           FROM expenses
          WHERE property_id = $1
          GROUP BY yr, mo ORDER BY yr, mo`, [propertyId]);
            // MRR from active contracts
            const { rows: mrrRows } = await client.query(`SELECT COALESCE(SUM(c.monthly_rent),0)::float AS mrr
           FROM contracts c
          WHERE c.property_id = $1 AND c.status = 'ACTIVE'`, [propertyId]);
            // Total rooms (for occupancy calc)
            const { rows: roomRows } = await client.query(`SELECT COUNT(*)::int AS total FROM rooms WHERE property_id=$1 AND deleted_at IS NULL`, [propertyId]);
            // Occupancy snapshot by month: active contracts whose range covers that month
            const { rows: occRows } = await client.query(`WITH months AS (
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
          GROUP BY mo ORDER BY mo`, [propertyId]);
            // First contract date
            const { rows: firstRows } = await client.query(`SELECT MIN(start_date)::text AS first_date FROM contracts WHERE property_id=$1`, [propertyId]);
            // Merge into a unified monthly map
            const totalRooms = roomRows[0]?.total ?? 1;
            const map = new Map();
            for (const r of revRows) {
                const k = `${r.yr}-${r.mo}`;
                const e = map.get(k) ?? { yr: r.yr, mo: r.mo, revenue: 0, expenses: 0, occupied: 0 };
                e.revenue += r.revenue;
                map.set(k, e);
            }
            for (const r of expRows) {
                const k = `${r.yr}-${r.mo}`;
                const e = map.get(k) ?? { yr: r.yr, mo: r.mo, revenue: 0, expenses: 0, occupied: 0 };
                e.expenses += r.expenses;
                map.set(k, e);
            }
            for (const r of occRows) {
                const k = `${r.yr}-${r.mo_num}`;
                const e = map.get(k) ?? { yr: r.yr, mo: r.mo_num, revenue: 0, expenses: 0, occupied: 0 };
                e.occupied = r.occupied;
                map.set(k, e);
            }
            const byMonth = Array.from(map.values())
                .sort((a, b) => a.yr !== b.yr ? a.yr - b.yr : a.mo - b.mo)
                .map(m => ({ ...m, net: m.revenue - m.expenses, occupancyPct: totalRooms > 0 ? Math.round((m.occupied / totalRooms) * 100) : 0 }));
            // Aggregate by year
            const yearMap = new Map();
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
                mrr: mrrRows[0]?.mrr ?? 0,
                firstContractDate: firstRows[0]?.first_date ?? null,
                totalRooms,
                byMonth,
                byYear,
            };
        });
    }
    getMonthDetail(propertyId, yr, mo) {
        return this.db.withTenantReadClient(async (client) => {
            const moStart = `${yr}-${String(mo).padStart(2, '0')}-01`;
            const moEnd = `${yr}-${String(mo).padStart(2, '0')}-${new Date(yr, mo, 0).getDate()}`;
            // 1. Payments received this month for this property
            const { rows: payments } = await client.query(`SELECT p.id, p.amount, p.payment_date, p.status, p.method,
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
          ORDER BY r.name, p.payment_date`, [propertyId, moStart, moEnd]);
            // 2. Expenses this month
            const { rows: expenses } = await client.query(`SELECT id, vendor, amount, category, expense_date
           FROM expenses
          WHERE property_id = $1
            AND expense_date BETWEEN $2 AND $3
          ORDER BY expense_date`, [propertyId, moStart, moEnd]);
            // 3. Occupied rooms this month (contracts covering any day in this month)
            const { rows: occupancy } = await client.query(`SELECT c.id AS contract_id, r.name AS room_name, c.contract_number, c.status,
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
          ORDER BY r.name`, [propertyId, moStart, moEnd]);
            // 4. Tickets created or active this month
            const { rows: tickets } = await client.query(`SELECT t.id, t.description AS title, t.category, t.status, t.priority, t.created_at,
                r.name AS room_name
           FROM tickets t
           LEFT JOIN rooms r ON r.id = t.room_id
          WHERE t.property_id = $1
            AND t.created_at::date BETWEEN $2 AND $3
          ORDER BY t.created_at DESC`, [propertyId, moStart, moEnd]);
            return {
                yr, mo,
                payments: payments.map(p => ({
                    id: p.id,
                    amount: Number(p.amount),
                    payment_date: p.payment_date.toISOString().slice(0, 10),
                    status: p.status,
                    method: p.method,
                    contract_number: p.contract_number,
                    room_name: p.room_name,
                    resident: `${p.first_name} ${p.last_name}`.trim(),
                })),
                expenses: expenses.map(e => ({
                    id: e.id,
                    vendor: e.vendor ?? '',
                    amount: Number(e.amount),
                    category: e.category,
                    expense_date: e.expense_date.toISOString().slice(0, 10),
                })),
                occupancy: occupancy.map(o => ({
                    contract_id: o.contract_id,
                    resident_id: o.resident_id,
                    room_name: o.room_name,
                    contract_number: o.contract_number,
                    status: o.status,
                    start_date: o.start_date.toISOString().slice(0, 10),
                    end_date: o.end_date ? o.end_date.toISOString().slice(0, 10) : null,
                    monthly_rent: Number(o.monthly_rent),
                    resident: `${o.first_name} ${o.last_name}`.trim(),
                })),
                tickets: tickets.map(t => ({
                    id: t.id,
                    title: t.title,
                    category: t.category,
                    status: t.status,
                    priority: t.priority,
                    created_at: t.created_at.toISOString().slice(0, 10),
                    room_name: t.room_name ?? '—',
                })),
            };
        });
    }
    createHistoricalContract(roomId, dto) {
        return this.db.withTenantClient(async (client) => {
            // Get room → property_id
            const { rows: roomRows } = await client.query(`SELECT id, property_id FROM rooms WHERE id=$1 AND company_id=$2`, [roomId, this.tenant.companyId]);
            if (!roomRows[0])
                throw new Error('Room not found');
            const propertyId = roomRows[0].property_id;
            // Find user+resident together — match on full name concat or first name only
            let residentId;
            const fullName = `${dto.first_name.trim()} ${dto.last_name.trim()}`.trim();
            const { rows: existing } = await client.query(`SELECT u.id AS user_id, r.id AS resident_id
           FROM users u JOIN residents r ON r.user_id=u.id AND r.company_id=$1
          WHERE u.company_id=$1
            AND lower(trim(coalesce(u.first_name,'') || ' ' || coalesce(u.last_name,''))) = lower($2)
          LIMIT 1`, [this.tenant.companyId, fullName]);
            if (existing[0]) {
                residentId = existing[0].resident_id;
            }
            else {
                const { rows: newUser } = await client.query(`INSERT INTO users (company_id, role, first_name, last_name, status) VALUES ($1,'RESIDENT',$2,$3,'INACTIVE') RETURNING id`, [this.tenant.companyId, dto.first_name.trim(), dto.last_name.trim()]);
                const { rows: newRes } = await client.query(`INSERT INTO residents (user_id, company_id, status) VALUES ($1,$2,'EGRESSED') RETURNING id`, [newUser[0].id, this.tenant.companyId]);
                residentId = newRes[0].id;
            }
            // Contract number — same sequence used by leasing.service
            const { rows: seqRows } = await client.query(`SELECT nextval('contract_seq')::text AS n`);
            const contractNumber = `C-${seqRows[0].n}`;
            // Create contract as COMPLETED
            const { rows: cRows } = await client.query(`INSERT INTO contracts (company_id, contract_number, resident_id, room_id, property_id,
          start_date, end_date, monthly_rent, deposit_amount, status, signed_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'FINISHED',NOW()) RETURNING *`, [this.tenant.companyId, contractNumber, residentId, roomId, propertyId,
                dto.start_date, dto.end_date, dto.monthly_rent, dto.monthly_rent]);
            const contract = cRows[0];
            // Generate monthly CONFIRMED payments for all months in range
            const start = new Date(dto.start_date + 'T00:00:00');
            const end = new Date(dto.end_date + 'T00:00:00');
            let d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
            while (d <= end) {
                await client.query(`INSERT INTO payments (company_id, contract_id, resident_id, amount, payment_date, method, status, confirmed_at)
           VALUES ($1,$2,$3,$4,$5,'TRANSFER','CONFIRMED',NOW())`, [this.tenant.companyId, contract.id, residentId, dto.monthly_rent, d.toISOString().slice(0, 10)]);
                d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
            }
            return contract;
        });
    }
    deleteRoomContract(roomId, contractId) {
        return this.db.withTenantClient(async (client) => {
            const { rows } = await client.query(`SELECT id FROM contracts WHERE id=$1 AND room_id=$2 AND company_id=$3`, [contractId, roomId, this.tenant.companyId]);
            if (!rows[0])
                throw new common_1.NotFoundException('Contract not found');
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
};
exports.PropertyService = PropertyService;
exports.PropertyService = PropertyService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext])
], PropertyService);
//# sourceMappingURL=property.service.js.map