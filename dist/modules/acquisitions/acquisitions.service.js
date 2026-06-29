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
exports.AcquisitionsService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
let AcquisitionsService = class AcquisitionsService {
    constructor(db) {
        this.db = db;
    }
    // ─── Acquisitions ─────────────────────────────────────────────────────────
    async listAcquisitions() {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`
        SELECT a.*,
          af.loan_type, af.down_payment_pct, af.interest_rate, af.term_months, af.monthly_pmi,
          COALESCE((
            SELECT SUM(qi.estimated_cost)
            FROM acq_inspection_items qi
            JOIN acq_inspection_zones z ON qi.zone_id = z.id
            WHERE z.acquisition_id = a.id AND qi.estimated_cost IS NOT NULL
          ), 0) AS estimated_renovation_total,
          (SELECT COUNT(*) FROM acq_inspection_items qi
           JOIN acq_inspection_zones z ON qi.zone_id = z.id
           WHERE z.acquisition_id = a.id AND qi.blocks_purchase = TRUE
          ) AS blocks_count
        FROM acquisitions a
        LEFT JOIN acquisition_financing af ON af.acquisition_id = a.id
        WHERE a.deleted_at IS NULL
        ORDER BY a.created_at DESC
      `);
            return rows;
        });
    }
    async getAcquisition(id) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows: [acq] } = await client.query(`
        SELECT a.*,
          row_to_json(af.*) AS financing,
          row_to_json(au.*) AS utilities,
          row_to_json(ao.*) AS opex,
          row_to_json(mh.*) AS mobile_home_park,
          row_to_json(al.*) AS learning
        FROM acquisitions a
        LEFT JOIN acquisition_financing af ON af.acquisition_id = a.id
        LEFT JOIN acquisition_utilities au ON au.acquisition_id = a.id
        LEFT JOIN acquisition_opex ao ON ao.acquisition_id = a.id
        LEFT JOIN mobile_home_park_data mh ON mh.acquisition_id = a.id
        LEFT JOIN acquisition_learning al ON al.acquisition_id = a.id
        WHERE a.id = $1 AND a.deleted_at IS NULL
      `, [id]);
            if (!acq)
                throw new common_1.NotFoundException('Acquisition not found');
            const { rows: zones } = await client.query(`
        SELECT z.*, COALESCE(
          json_agg(i.* ORDER BY i.sort_order) FILTER (WHERE i.id IS NOT NULL), '[]'
        ) AS items
        FROM acq_inspection_zones z
        LEFT JOIN acq_inspection_items i ON i.zone_id = z.id
        WHERE z.acquisition_id = $1
        GROUP BY z.id
        ORDER BY z.sort_order
      `, [id]);
            acq.inspection_zones = zones;
            const { rows: quotes } = await client.query(`
        SELECT qr.*,
          row_to_json(c.*) AS contractor,
          COALESCE(
            json_agg(qi.* ORDER BY qi.sort_order) FILTER (WHERE qi.id IS NOT NULL), '[]'
          ) AS items
        FROM quote_requests qr
        JOIN contractors c ON c.id = qr.contractor_id
        LEFT JOIN quote_request_items qi ON qi.request_id = qr.id
        WHERE qr.acquisition_id = $1
        GROUP BY qr.id, c.id
        ORDER BY qr.created_at DESC
      `, [id]);
            acq.quote_requests = quotes;
            return acq;
        });
    }
    async createAcquisition(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: [acq] } = await client.query(`
        INSERT INTO acquisitions (company_id, name, acquisition_type, address, city, asking_price, negotiated_price, notes)
        VALUES (current_setting('app.company_id')::uuid, $1,$2,$3,$4,$5,$6,$7)
        RETURNING *
      `, [
                dto.name, dto.acquisition_type ?? 'CASA',
                dto.address ?? null, dto.city ?? null,
                dto.asking_price ?? null, dto.negotiated_price ?? null, dto.notes ?? null,
            ]);
            await client.query(`INSERT INTO acquisition_financing (acquisition_id) VALUES ($1) ON CONFLICT DO NOTHING`, [acq.id]);
            await client.query(`INSERT INTO acquisition_utilities (acquisition_id) VALUES ($1) ON CONFLICT DO NOTHING`, [acq.id]);
            await client.query(`INSERT INTO acquisition_opex (acquisition_id) VALUES ($1) ON CONFLICT DO NOTHING`, [acq.id]);
            return acq;
        });
    }
    async updateAcquisition(id, dto) {
        return this.db.withTenantClient(async (client) => {
            const fields = [];
            const vals = [];
            let i = 1;
            const add = (col, val) => {
                if (val !== undefined) {
                    fields.push(`${col} = $${i++}`);
                    vals.push(val);
                }
            };
            add('name', dto.name);
            add('acquisition_type', dto.acquisition_type);
            add('status', dto.status);
            add('decision', dto.decision);
            add('decision_reason', dto.decision_reason);
            add('address', dto.address);
            add('city', dto.city);
            add('state_region', dto.state_region);
            add('zip', dto.zip);
            add('year_built', dto.year_built);
            add('lot_size_sqft', dto.lot_size_sqft);
            add('built_area_sqft', dto.built_area_sqft);
            add('current_bedrooms', dto.current_bedrooms);
            add('current_bathrooms', dto.current_bathrooms);
            add('has_garage', dto.has_garage);
            add('has_basement', dto.has_basement);
            add('has_hoa', dto.has_hoa);
            add('hoa_monthly', dto.hoa_monthly);
            add('annual_taxes', dto.annual_taxes);
            add('annual_insurance_estimate', dto.annual_insurance_estimate);
            add('asking_price', dto.asking_price);
            add('negotiated_price', dto.negotiated_price);
            add('arv', dto.arv);
            add('closing_costs_pct', dto.closing_costs_pct);
            add('inspection_cost', dto.inspection_cost);
            add('appraisal_cost', dto.appraisal_cost);
            add('permit_costs', dto.permit_costs);
            add('legal_costs', dto.legal_costs);
            add('potential_bedrooms', dto.potential_bedrooms);
            add('potential_bathrooms', dto.potential_bathrooms);
            if (dto.convertible_spaces !== undefined) {
                fields.push(`convertible_spaces = $${i++}`);
                vals.push(JSON.stringify(dto.convertible_spaces));
            }
            add('expected_monthly_rent_per_room', dto.expected_monthly_rent_per_room);
            add('expected_occupancy_pct', dto.expected_occupancy_pct);
            add('notes', dto.notes);
            if (!fields.length) {
                const { rows: [existing] } = await client.query(`SELECT * FROM acquisitions WHERE id = $1`, [id]);
                return existing;
            }
            fields.push(`updated_at = NOW()`);
            const { rows: [acq] } = await client.query(`UPDATE acquisitions SET ${fields.join(', ')} WHERE id = $${i} AND deleted_at IS NULL RETURNING *`, [...vals, id]);
            if (!acq)
                throw new common_1.NotFoundException('Acquisition not found');
            return acq;
        });
    }
    async deleteAcquisition(id) {
        return this.db.withTenantClient(async (client) => {
            await client.query(`UPDATE acquisitions SET deleted_at = NOW() WHERE id = $1`, [id]);
            return { deleted: true };
        });
    }
    // ─── Sub-sections (upsert) ────────────────────────────────────────────────
    async upsertFinancing(acquisitionId, dto) {
        return this.db.withTenantClient(async (client) => {
            const fields = [];
            const vals = [];
            let i = 1;
            const add = (col, val) => {
                if (val !== undefined) {
                    fields.push(`${col} = $${i++}`);
                    vals.push(val);
                }
            };
            add('loan_type', dto.loan_type);
            add('down_payment_pct', dto.down_payment_pct);
            add('interest_rate', dto.interest_rate);
            add('term_months', dto.term_months);
            add('monthly_pmi', dto.monthly_pmi);
            add('origination_fee_pct', dto.origination_fee_pct);
            add('seller_concessions', dto.seller_concessions);
            add('notes', dto.notes);
            const setClause = fields.length ? [...fields, `updated_at = NOW()`].join(', ') : `updated_at = NOW()`;
            const { rows: [row] } = await client.query(`
        INSERT INTO acquisition_financing (acquisition_id) VALUES ($${i})
        ON CONFLICT (acquisition_id) DO UPDATE SET ${setClause}
        RETURNING *
      `, [...vals, acquisitionId]);
            return row;
        });
    }
    async upsertUtilities(acquisitionId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: [row] } = await client.query(`
        INSERT INTO acquisition_utilities (acquisition_id, water_monthly, electricity_monthly, gas_monthly, internet_monthly, trash_monthly, sewage_monthly, notes)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
        ON CONFLICT (acquisition_id) DO UPDATE SET
          water_monthly=$2, electricity_monthly=$3, gas_monthly=$4,
          internet_monthly=$5, trash_monthly=$6, sewage_monthly=$7, notes=$8, updated_at=NOW()
        RETURNING *
      `, [acquisitionId,
                dto.water_monthly ?? 0, dto.electricity_monthly ?? 0, dto.gas_monthly ?? 0,
                dto.internet_monthly ?? 0, dto.trash_monthly ?? 0, dto.sewage_monthly ?? 0,
                dto.notes ?? null]);
            return row;
        });
    }
    async upsertOpex(acquisitionId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: [row] } = await client.query(`
        INSERT INTO acquisition_opex (acquisition_id, landscaping_monthly, pest_control_monthly, cleaning_monthly, maintenance_monthly, capex_reserve_pct, vacancy_rate_pct, appreciation_annual_pct, holding_years, notes)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        ON CONFLICT (acquisition_id) DO UPDATE SET
          landscaping_monthly=$2, pest_control_monthly=$3, cleaning_monthly=$4,
          maintenance_monthly=$5, capex_reserve_pct=$6, vacancy_rate_pct=$7,
          appreciation_annual_pct=$8, holding_years=$9, notes=$10, updated_at=NOW()
        RETURNING *
      `, [acquisitionId,
                dto.landscaping_monthly ?? 0, dto.pest_control_monthly ?? 0,
                dto.cleaning_monthly ?? 0, dto.maintenance_monthly ?? 0,
                dto.capex_reserve_pct ?? 5, dto.vacancy_rate_pct ?? 10,
                dto.appreciation_annual_pct ?? 3, dto.holding_years ?? 5,
                dto.notes ?? null]);
            return row;
        });
    }
    async upsertMobileHomePark(acquisitionId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: [row] } = await client.query(`
        INSERT INTO mobile_home_park_data (acquisition_id, park_name, park_address, lot_rent_monthly, deposit_required, annual_lot_rent_increase_pct, age_restriction_min, approval_requirements, park_restrictions, transport_cost, installation_cost, connection_costs, notes)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
        ON CONFLICT (acquisition_id) DO UPDATE SET
          park_name=$2, park_address=$3, lot_rent_monthly=$4, deposit_required=$5,
          annual_lot_rent_increase_pct=$6, age_restriction_min=$7,
          approval_requirements=$8, park_restrictions=$9,
          transport_cost=$10, installation_cost=$11, connection_costs=$12, notes=$13, updated_at=NOW()
        RETURNING *
      `, [acquisitionId,
                dto.park_name ?? null, dto.park_address ?? null,
                dto.lot_rent_monthly ?? null, dto.deposit_required ?? null,
                dto.annual_lot_rent_increase_pct ?? null, dto.age_restriction_min ?? 0,
                dto.approval_requirements ?? null, dto.park_restrictions ?? null,
                dto.transport_cost ?? null, dto.installation_cost ?? null,
                dto.connection_costs ?? null, dto.notes ?? null]);
            return row;
        });
    }
    // ─── Inspection Zones ─────────────────────────────────────────────────────
    async createZone(acquisitionId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: [row] } = await client.query(`
        INSERT INTO acq_inspection_zones (acquisition_id, zone_type, zone_label, sort_order)
        VALUES ($1,$2,$3,$4) RETURNING *
      `, [acquisitionId, dto.zone_type, dto.zone_label ?? null, dto.sort_order ?? 0]);
            return row;
        });
    }
    async deleteZone(zoneId) {
        return this.db.withTenantClient(async (client) => {
            await client.query(`DELETE FROM acq_inspection_zones WHERE id = $1`, [zoneId]);
            return { deleted: true };
        });
    }
    // ─── Inspection Items ─────────────────────────────────────────────────────
    async createItem(zoneId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: [row] } = await client.query(`
        INSERT INTO acq_inspection_items (zone_id, element, condition, severity, blocks_purchase, description, photo_urls, estimated_cost, catalog_item_id, notes, sort_order)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *
      `, [zoneId, dto.element,
                dto.condition ?? 'BUENO', dto.severity ?? null,
                dto.blocks_purchase ?? false, dto.description ?? null,
                dto.photo_urls ?? [], dto.estimated_cost ?? null,
                dto.catalog_item_id ?? null, dto.notes ?? null, dto.sort_order ?? 0]);
            await this.recomputeBlocksCount(client, zoneId);
            return row;
        });
    }
    async updateItem(itemId, dto) {
        return this.db.withTenantClient(async (client) => {
            const fields = [];
            const vals = [];
            let i = 1;
            const add = (col, val) => {
                if (val !== undefined) {
                    fields.push(`${col} = $${i++}`);
                    vals.push(val);
                }
            };
            add('element', dto.element);
            add('condition', dto.condition);
            add('severity', dto.severity);
            add('blocks_purchase', dto.blocks_purchase);
            add('description', dto.description);
            add('photo_urls', dto.photo_urls);
            add('estimated_cost', dto.estimated_cost);
            add('catalog_item_id', dto.catalog_item_id);
            add('notes', dto.notes);
            if (!fields.length) {
                const { rows: [r] } = await client.query(`SELECT * FROM acq_inspection_items WHERE id=$1`, [itemId]);
                return r;
            }
            fields.push(`updated_at = NOW()`);
            const { rows: [row] } = await client.query(`UPDATE acq_inspection_items SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`, [...vals, itemId]);
            if (!row)
                throw new common_1.NotFoundException('Item not found');
            await this.recomputeBlocksCount(client, row.zone_id);
            return row;
        });
    }
    async deleteItem(itemId) {
        return this.db.withTenantClient(async (client) => {
            const { rows: [row] } = await client.query(`DELETE FROM acq_inspection_items WHERE id = $1 RETURNING zone_id`, [itemId]);
            if (row)
                await this.recomputeBlocksCount(client, row.zone_id);
            return { deleted: true };
        });
    }
    async recomputeBlocksCount(client, zoneId) {
        await client.query(`
      UPDATE acquisitions SET blocks_purchase_count = (
        SELECT COUNT(*) FROM acq_inspection_items qi
        JOIN acq_inspection_zones z ON qi.zone_id = z.id
        WHERE z.acquisition_id = (SELECT acquisition_id FROM acq_inspection_zones WHERE id = $1)
          AND qi.blocks_purchase = TRUE
      ), updated_at = NOW()
      WHERE id = (SELECT acquisition_id FROM acq_inspection_zones WHERE id = $1)
    `, [zoneId]);
    }
    // ─── Contractors ──────────────────────────────────────────────────────────
    async listContractors() {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT * FROM contractors WHERE active = TRUE ORDER BY name`);
            return rows;
        });
    }
    async createContractor(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: [row] } = await client.query(`
        INSERT INTO contractors (company_id, name, specialty, email, phone, website, notes)
        VALUES (current_setting('app.company_id')::uuid,$1,$2,$3,$4,$5,$6) RETURNING *
      `, [dto.name, dto.specialty ?? null, dto.email ?? null, dto.phone ?? null, dto.website ?? null, dto.notes ?? null]);
            return row;
        });
    }
    async updateContractor(id, dto) {
        return this.db.withTenantClient(async (client) => {
            const fields = [];
            const vals = [];
            let i = 1;
            const add = (col, val) => {
                if (val !== undefined) {
                    fields.push(`${col} = $${i++}`);
                    vals.push(val);
                }
            };
            add('name', dto.name);
            add('specialty', dto.specialty);
            add('email', dto.email);
            add('phone', dto.phone);
            add('website', dto.website);
            add('notes', dto.notes);
            add('active', dto.active);
            if (!fields.length) {
                const { rows: [r] } = await client.query(`SELECT * FROM contractors WHERE id=$1`, [id]);
                return r;
            }
            fields.push(`updated_at = NOW()`);
            const { rows: [row] } = await client.query(`UPDATE contractors SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`, [...vals, id]);
            if (!row)
                throw new common_1.NotFoundException('Contractor not found');
            return row;
        });
    }
    async deleteContractor(id) {
        return this.db.withTenantClient(async (client) => {
            await client.query(`UPDATE contractors SET active = FALSE, updated_at = NOW() WHERE id = $1`, [id]);
            return { deleted: true };
        });
    }
    // ─── Quote Requests ────────────────────────────────────────────────────────
    async createQuoteRequest(acquisitionId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: [row] } = await client.query(`
        INSERT INTO quote_requests (acquisition_id, contractor_id, message, photo_urls, inspection_item_ids)
        VALUES ($1,$2,$3,$4,$5) RETURNING *
      `, [acquisitionId, dto.contractor_id, dto.message ?? null, dto.photo_urls ?? [], dto.inspection_item_ids ?? []]);
            return row;
        });
    }
    async updateQuoteRequest(requestId, dto) {
        return this.db.withTenantClient(async (client) => {
            const fields = [];
            const vals = [];
            let i = 1;
            const add = (col, val) => {
                if (val !== undefined) {
                    fields.push(`${col} = $${i++}`);
                    vals.push(val);
                }
            };
            add('status', dto.status);
            add('message', dto.message);
            add('photo_urls', dto.photo_urls);
            add('total_quoted', dto.total_quoted);
            add('notes', dto.notes);
            if (dto.status === 'SENT')
                fields.push(`sent_at = NOW()`);
            if (dto.status === 'QUOTED')
                fields.push(`quoted_at = NOW()`);
            if (fields.length) {
                fields.push(`updated_at = NOW()`);
                await client.query(`UPDATE quote_requests SET ${fields.join(', ')} WHERE id = $${i}`, [...vals, requestId]);
            }
            if (dto.items) {
                await client.query(`DELETE FROM quote_request_items WHERE request_id = $1`, [requestId]);
                for (const [idx, item] of dto.items.entries()) {
                    await client.query(`
            INSERT INTO quote_request_items (request_id, description, quantity, unit, unit_price, notes, sort_order)
            VALUES ($1,$2,$3,$4,$5,$6,$7)
          `, [requestId, item.description, item.quantity, item.unit, item.unit_price, item.notes ?? null, item.sort_order ?? idx]);
                }
                await client.query(`
          UPDATE quote_requests SET total_quoted = (
            SELECT COALESCE(SUM(quantity * unit_price), 0) FROM quote_request_items WHERE request_id = $1
          ), updated_at = NOW() WHERE id = $1
        `, [requestId]);
            }
            const { rows: [row] } = await client.query(`SELECT * FROM quote_requests WHERE id = $1`, [requestId]);
            return row;
        });
    }
    // ─── Learning ─────────────────────────────────────────────────────────────
    async upsertLearning(acquisitionId, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: [row] } = await client.query(`
        INSERT INTO acquisition_learning (acquisition_id, projected_roi, projected_cap_rate, projected_renovation_cost, projected_monthly_cashflow, projected_dscr, actual_roi, actual_cap_rate, actual_renovation_cost, actual_monthly_cashflow, actual_dscr, inspector_name, inspection_date, notes)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
        ON CONFLICT (acquisition_id) DO UPDATE SET
          projected_roi = COALESCE(EXCLUDED.projected_roi, acquisition_learning.projected_roi),
          projected_cap_rate = COALESCE(EXCLUDED.projected_cap_rate, acquisition_learning.projected_cap_rate),
          projected_renovation_cost = COALESCE(EXCLUDED.projected_renovation_cost, acquisition_learning.projected_renovation_cost),
          projected_monthly_cashflow = COALESCE(EXCLUDED.projected_monthly_cashflow, acquisition_learning.projected_monthly_cashflow),
          projected_dscr = COALESCE(EXCLUDED.projected_dscr, acquisition_learning.projected_dscr),
          actual_roi = COALESCE(EXCLUDED.actual_roi, acquisition_learning.actual_roi),
          actual_cap_rate = COALESCE(EXCLUDED.actual_cap_rate, acquisition_learning.actual_cap_rate),
          actual_renovation_cost = COALESCE(EXCLUDED.actual_renovation_cost, acquisition_learning.actual_renovation_cost),
          actual_monthly_cashflow = COALESCE(EXCLUDED.actual_monthly_cashflow, acquisition_learning.actual_monthly_cashflow),
          actual_dscr = COALESCE(EXCLUDED.actual_dscr, acquisition_learning.actual_dscr),
          inspector_name = COALESCE(EXCLUDED.inspector_name, acquisition_learning.inspector_name),
          inspection_date = COALESCE(EXCLUDED.inspection_date, acquisition_learning.inspection_date),
          notes = COALESCE(EXCLUDED.notes, acquisition_learning.notes),
          updated_at = NOW()
        RETURNING *
      `, [
                acquisitionId,
                dto.projected_roi ?? null, dto.projected_cap_rate ?? null,
                dto.projected_renovation_cost ?? null, dto.projected_monthly_cashflow ?? null, dto.projected_dscr ?? null,
                dto.actual_roi ?? null, dto.actual_cap_rate ?? null,
                dto.actual_renovation_cost ?? null, dto.actual_monthly_cashflow ?? null, dto.actual_dscr ?? null,
                dto.inspector_name ?? null, dto.inspection_date ?? null, dto.notes ?? null,
            ]);
            return row;
        });
    }
};
exports.AcquisitionsService = AcquisitionsService;
exports.AcquisitionsService = AcquisitionsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService])
], AcquisitionsService);
//# sourceMappingURL=acquisitions.service.js.map