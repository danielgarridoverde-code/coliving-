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
exports.EvaluationsService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../common/database/database.service");
const tenant_context_1 = require("../../common/tenancy/tenant-context");
/** Default renovation catalog — prices in CRC (Costa Rican Colón). */
const CATALOG_DEFAULTS = [
    // CARPINTERÍA
    { category: 'CARPINTERÍA', item_code: 'CARP-PUERTA-INT', description: 'Puerta interior (incluye instalación)', unit: 'unidad', unit_price: 65000, sort_order: 1 },
    { category: 'CARPINTERÍA', item_code: 'CARP-PUERTA-EXT', description: 'Puerta exterior (incluye instalación)', unit: 'unidad', unit_price: 95000, sort_order: 2 },
    { category: 'CARPINTERÍA', item_code: 'CARP-VENTANA-STD', description: 'Ventana estándar (incluye instalación)', unit: 'unidad', unit_price: 75000, sort_order: 3 },
    { category: 'CARPINTERÍA', item_code: 'CARP-VENTANA-BANO', description: 'Ventana de baño (incluye instalación)', unit: 'unidad', unit_price: 45000, sort_order: 4 },
    // BAÑOS
    { category: 'BAÑOS', item_code: 'BANO-DUCHA-PISO', description: 'Ducha de piso (instalación completa)', unit: 'unidad', unit_price: 180000, sort_order: 1 },
    { category: 'BAÑOS', item_code: 'BANO-DUCHA-TINA', description: 'Ducha tipo tina (instalación completa)', unit: 'unidad', unit_price: 280000, sort_order: 2 },
    { category: 'BAÑOS', item_code: 'BANO-INODORO', description: 'Cambio de inodoro (incluye material)', unit: 'unidad', unit_price: 120000, sort_order: 3 },
    { category: 'BAÑOS', item_code: 'BANO-LAVAMANOS', description: 'Cambio de lavamanos (incluye material)', unit: 'unidad', unit_price: 85000, sort_order: 4 },
    // COCINA
    { category: 'COCINA', item_code: 'COC-MUEBLE-24P', description: 'Mueble de cocina 24" pintado (por unidad)', unit: 'unidad', unit_price: 55000, sort_order: 1 },
    { category: 'COCINA', item_code: 'COC-MUEBLE-24PP', description: 'Mueble de cocina 24" para pintar (por unidad)', unit: 'unidad', unit_price: 38000, sort_order: 2 },
    { category: 'COCINA', item_code: 'COC-MUEBLE-36P', description: 'Mueble de cocina 36" pintado (por unidad)', unit: 'unidad', unit_price: 80000, sort_order: 3 },
    { category: 'COCINA', item_code: 'COC-MUEBLE-36PP', description: 'Mueble de cocina 36" para pintar (por unidad)', unit: 'unidad', unit_price: 55000, sort_order: 4 },
    { category: 'COCINA', item_code: 'COC-LLAVE-FREG', description: 'Cambio de llave de fregadero', unit: 'unidad', unit_price: 35000, sort_order: 5 },
    { category: 'COCINA', item_code: 'COC-FREGADERO', description: 'Cambio de fregadero (incluye material)', unit: 'unidad', unit_price: 75000, sort_order: 6 },
    // PISOS
    { category: 'PISOS', item_code: 'PISO-DEMO', description: 'Demolición piso existente', unit: 'm²', unit_price: 4000, sort_order: 1 },
    { category: 'PISOS', item_code: 'PISO-PORCELANATO', description: 'Instalación piso porcelanato (mano de obra)', unit: 'm²', unit_price: 18000, sort_order: 2 },
    { category: 'PISOS', item_code: 'PISO-CERAMICO', description: 'Instalación piso cerámico (mano de obra)', unit: 'm²', unit_price: 15000, sort_order: 3 },
    { category: 'PISOS', item_code: 'PISO-LAMINADO', description: 'Instalación piso laminado (mano de obra)', unit: 'm²', unit_price: 12000, sort_order: 4 },
    { category: 'PISOS', item_code: 'PISO-VINILO', description: 'Instalación piso vinilo (mano de obra)', unit: 'm²', unit_price: 8000, sort_order: 5 },
    // PINTURA
    { category: 'PINTURA', item_code: 'PINT-INTERIOR', description: 'Pintura interior 2 manos (mano de obra)', unit: 'm²', unit_price: 6000, sort_order: 1 },
    { category: 'PINTURA', item_code: 'PINT-EXTERIOR', description: 'Pintura exterior 2 manos (mano de obra)', unit: 'm²', unit_price: 8000, sort_order: 2 },
    { category: 'PINTURA', item_code: 'PINT-CIELOS', description: 'Pintura cielos rasos', unit: 'm²', unit_price: 5000, sort_order: 3 },
    // PLOMERÍA
    { category: 'PLOMERÍA', item_code: 'PLO-LLAVE-PASO', description: 'Cambio de llave de paso / mano', unit: 'unidad', unit_price: 22000, sort_order: 1 },
    { category: 'PLOMERÍA', item_code: 'PLO-LLAVE-BANO', description: 'Cambio de llave de mano (baño)', unit: 'unidad', unit_price: 28000, sort_order: 2 },
    { category: 'PLOMERÍA', item_code: 'PLO-SIFON', description: 'Cambio de sifón', unit: 'unidad', unit_price: 12000, sort_order: 3 },
    { category: 'PLOMERÍA', item_code: 'PLO-FLEXIBLE', description: 'Cambio de flexible', unit: 'unidad', unit_price: 7000, sort_order: 4 },
    // ELECTRICIDAD
    { category: 'ELECTRICIDAD', item_code: 'ELEC-PUNTO', description: 'Punto eléctrico nuevo', unit: 'unidad', unit_price: 28000, sort_order: 1 },
    { category: 'ELECTRICIDAD', item_code: 'ELEC-TOMACORR', description: 'Cambio de tomacorriente', unit: 'unidad', unit_price: 8000, sort_order: 2 },
    { category: 'ELECTRICIDAD', item_code: 'ELEC-INTERRUPTOR', description: 'Cambio de interruptor', unit: 'unidad', unit_price: 8000, sort_order: 3 },
    { category: 'ELECTRICIDAD', item_code: 'ELEC-TABLERO', description: 'Revisión/ampliación tablero eléctrico', unit: 'global', unit_price: 45000, sort_order: 4 },
    { category: 'ELECTRICIDAD', item_code: 'ELEC-LAMPARA', description: 'Instalación de lámpara/luminaria', unit: 'unidad', unit_price: 12000, sort_order: 5 },
    // JARDINERÍA
    { category: 'JARDINERÍA', item_code: 'JARD-LIMPIEZA', description: 'Limpieza / chapea básica', unit: 'm²', unit_price: 3500, sort_order: 1 },
    { category: 'JARDINERÍA', item_code: 'JARD-DISENO', description: 'Diseño + siembra jardín', unit: 'm²', unit_price: 8000, sort_order: 2 },
    { category: 'JARDINERÍA', item_code: 'JARD-ARBOL', description: 'Poda de árbol', unit: 'unidad', unit_price: 25000, sort_order: 3 },
    // VARIOS
    { category: 'VARIOS', item_code: 'VAR-PORTON', description: 'Portón metálico (incluye instalación)', unit: 'unidad', unit_price: 350000, sort_order: 1 },
    { category: 'VARIOS', item_code: 'VAR-REJA', description: 'Reja para ventana', unit: 'unidad', unit_price: 85000, sort_order: 2 },
    { category: 'VARIOS', item_code: 'VAR-IMPERM', description: 'Impermeabilización de techo', unit: 'm²', unit_price: 15000, sort_order: 3 },
    { category: 'VARIOS', item_code: 'VAR-LIMPIEZA', description: 'Limpieza general final de obra', unit: 'm²', unit_price: 5000, sort_order: 4 },
];
let EvaluationsService = class EvaluationsService {
    constructor(db, tenant) {
        this.db = db;
        this.tenant = tenant;
    }
    /** Returns catalog for company, auto-seeding defaults if empty. */
    getCatalog() {
        return this.db.withTenantClient(async (client) => {
            const { rows: existing } = await client.query(`SELECT COUNT(*) AS cnt FROM renovation_catalog WHERE company_id=$1 AND active=TRUE`, [this.tenant.companyId]);
            if (parseInt(existing[0].cnt) === 0) {
                for (const item of CATALOG_DEFAULTS) {
                    await client.query(`INSERT INTO renovation_catalog (company_id, category, item_code, description, unit, unit_price, sort_order)
             VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING`, [this.tenant.companyId, item.category, item.item_code, item.description, item.unit, item.unit_price, item.sort_order]);
                }
            }
            const { rows } = await client.query(`SELECT * FROM renovation_catalog WHERE company_id=$1 AND active=TRUE ORDER BY category, sort_order, description`, [this.tenant.companyId]);
            return rows;
        });
    }
    updateCatalogItem(id, dto) {
        return this.db.withTenantClient(async (client) => {
            const sets = [];
            const params = [id, this.tenant.companyId];
            if (dto.unit_price !== undefined) {
                params.push(dto.unit_price);
                sets.push(`unit_price=$${params.length}`);
            }
            if (dto.notes !== undefined) {
                params.push(dto.notes);
                sets.push(`notes=$${params.length}`);
            }
            if (dto.active !== undefined) {
                params.push(dto.active);
                sets.push(`active=$${params.length}`);
            }
            if (!sets.length)
                throw new Error('Nothing to update');
            const { rows } = await client.query(`UPDATE renovation_catalog SET ${sets.join(',')} WHERE id=$1 AND company_id=$2 RETURNING *`, params);
            if (!rows[0])
                throw new common_1.NotFoundException('Catalog item not found');
            return rows[0];
        });
    }
    listEvaluations() {
        return this.db.withTenantReadClient(async (client) => {
            const { rows } = await client.query(`SELECT e.*,
                COALESCE((SELECT SUM(subtotal) FROM evaluation_line_items WHERE evaluation_id=e.id),0) AS renovation_cost
           FROM property_evaluations e
          WHERE e.company_id=$1 AND e.deleted_at IS NULL
          ORDER BY e.created_at DESC`, [this.tenant.companyId]);
            return rows;
        });
    }
    getEvaluation(id) {
        return this.db.withTenantReadClient(async (client) => {
            const { rows: [ev] } = await client.query(`SELECT * FROM property_evaluations WHERE id=$1 AND company_id=$2 AND deleted_at IS NULL`, [id, this.tenant.companyId]);
            if (!ev)
                throw new common_1.NotFoundException('Evaluation not found');
            const { rows: items } = await client.query(`SELECT * FROM evaluation_line_items WHERE evaluation_id=$1 ORDER BY category, sort_order, created_at`, [id]);
            return { ...ev, line_items: items };
        });
    }
    createEvaluation(dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: [ev] } = await client.query(`INSERT INTO property_evaluations
           (company_id, name, address, city, asking_price, negotiated_price, closing_costs_pct,
            num_rooms, sqm_total, expected_monthly_rent_per_room, expected_occupancy_pct,
            monthly_opex_estimate, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         RETURNING *`, [
                this.tenant.companyId,
                dto.name, dto.address ?? null, dto.city ?? null,
                dto.asking_price ?? null, dto.negotiated_price ?? null,
                dto.closing_costs_pct ?? 3.5,
                dto.num_rooms, dto.sqm_total ?? null,
                dto.expected_monthly_rent_per_room ?? null,
                dto.expected_occupancy_pct ?? 90,
                dto.monthly_opex_estimate ?? 0,
                dto.notes ?? null,
            ]);
            return ev;
        });
    }
    updateEvaluation(id, dto) {
        return this.db.withTenantClient(async (client) => {
            const fields = [
                'name', 'address', 'city', 'asking_price', 'negotiated_price', 'closing_costs_pct',
                'num_rooms', 'sqm_total', 'expected_monthly_rent_per_room', 'expected_occupancy_pct',
                'monthly_opex_estimate', 'notes', 'status',
            ];
            const sets = ['updated_at=NOW()'];
            const params = [id, this.tenant.companyId];
            for (const f of fields) {
                if (dto[f] !== undefined) {
                    params.push(dto[f]);
                    sets.push(`${f}=$${params.length}`);
                }
            }
            const { rows: [ev] } = await client.query(`UPDATE property_evaluations SET ${sets.join(',')}
          WHERE id=$1 AND company_id=$2 AND deleted_at IS NULL RETURNING *`, params);
            if (!ev)
                throw new common_1.NotFoundException('Evaluation not found');
            return ev;
        });
    }
    /** Replaces all line items for an evaluation atomically. */
    saveLineItems(id, dto) {
        return this.db.withTenantClient(async (client) => {
            const { rows: [ev] } = await client.query(`SELECT id FROM property_evaluations WHERE id=$1 AND company_id=$2 AND deleted_at IS NULL`, [id, this.tenant.companyId]);
            if (!ev)
                throw new common_1.NotFoundException('Evaluation not found');
            await client.query(`DELETE FROM evaluation_line_items WHERE evaluation_id=$1`, [id]);
            for (let i = 0; i < dto.items.length; i++) {
                const item = dto.items[i];
                await client.query(`INSERT INTO evaluation_line_items
             (evaluation_id, catalog_item_id, category, description, unit, unit_price, quantity, notes, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [id, item.catalog_item_id ?? null, item.category, item.description,
                    item.unit, item.unit_price, item.quantity, item.notes ?? null, item.sort_order ?? i]);
            }
            await client.query(`UPDATE property_evaluations SET updated_at=NOW() WHERE id=$1`, [id]);
            const { rows: items } = await client.query(`SELECT * FROM evaluation_line_items WHERE evaluation_id=$1 ORDER BY category, sort_order`, [id]);
            return items;
        });
    }
    deleteEvaluation(id) {
        return this.db.withTenantClient(async (client) => {
            const { rows: [ev] } = await client.query(`UPDATE property_evaluations SET deleted_at=NOW()
          WHERE id=$1 AND company_id=$2 AND deleted_at IS NULL RETURNING id`, [id, this.tenant.companyId]);
            if (!ev)
                throw new common_1.NotFoundException('Evaluation not found');
            return { deleted: true };
        });
    }
};
exports.EvaluationsService = EvaluationsService;
exports.EvaluationsService = EvaluationsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        tenant_context_1.TenantContext])
], EvaluationsService);
//# sourceMappingURL=evaluations.service.js.map