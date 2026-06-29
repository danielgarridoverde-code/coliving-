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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PremiumReassignmentListener = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const pg_1 = require("pg");
const database_service_1 = require("../../../common/database/database.service");
const domain_events_1 = require("../../../common/events/domain-events");
const event_bus_service_1 = require("../../../common/events/event-bus.service");
/**
 * "Premium Resource Reassignment" automation_rule: on PremiumSlotAvailable,
 * rank residents by equity_scores (lowest premium_count first, tiebreak by
 * cancellations/no_shows) excluding anyone already offered+expired for this
 * slot, and offer the top-ranked resident a 20-minute window. On
 * PremiumPriorityExpired, recurse to the next-ranked resident.
 */
let PremiumReassignmentListener = class PremiumReassignmentListener {
    constructor(pool, bus) {
        this.pool = pool;
        this.bus = bus;
    }
    async onSlotAvailable(envelope) {
        await this.offerNext(envelope.company_id, envelope.payload);
    }
    async onPriorityExpired(envelope) {
        await this.offerNext(envelope.company_id, envelope.payload);
    }
    async offerNext(companyId, slot) {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const { rows: resourceRows } = await client.query(`SELECT type FROM shared_resources WHERE id=$1`, [slot.resource_id]);
            const resourceType = resourceRows[0]?.type;
            if (!resourceType) {
                await client.query('COMMIT');
                return;
            }
            const { rows: alreadyOffered } = await client.query(`SELECT resident_id FROM premium_assignments WHERE resource_id=$1 AND slot_start=$2`, [slot.resource_id, slot.slot_start]);
            const excluded = alreadyOffered.map((r) => r.resident_id);
            const { rows: candidates } = await client.query(`SELECT r.id AS resident_id, COALESCE(es.premium_count,0) AS premium_count,
                COALESCE(es.cancellations,0) AS cancellations, COALESCE(es.no_shows,0) AS no_shows
           FROM residents r
           LEFT JOIN equity_scores es ON es.resident_id = r.id AND es.resource_type=$1
          WHERE r.company_id=$2 AND r.status='ACTIVE'
            AND r.id != ALL($3::uuid[])
          ORDER BY premium_count ASC, (cancellations + no_shows) ASC
          LIMIT 1`, [resourceType, companyId, excluded]);
            const winner = candidates[0];
            if (!winner) {
                await client.query('COMMIT');
                return;
            }
            const deadline = new Date(Date.now() + 20 * 60 * 1000).toISOString();
            await client.query(`INSERT INTO premium_assignments (resource_id, slot_start, slot_end, resident_id, response_deadline, response)
         VALUES ($1,$2,$3,$4,$5,'PENDING')`, [slot.resource_id, slot.slot_start, slot.slot_end, winner.resident_id, deadline]);
            await client.query('COMMIT');
            await this.bus.publish(domain_events_1.DomainEvent.PREMIUM_PRIORITY_OFFERED, companyId, { user_id: null, role: 'SYSTEM' }, { resident_id: winner.resident_id }, { resource_id: slot.resource_id, slot_start: slot.slot_start, slot_end: slot.slot_end, response_deadline: deadline });
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
};
exports.PremiumReassignmentListener = PremiumReassignmentListener;
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.PREMIUM_SLOT_AVAILABLE),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PremiumReassignmentListener.prototype, "onSlotAvailable", null);
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.PREMIUM_PRIORITY_EXPIRED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PremiumReassignmentListener.prototype, "onPriorityExpired", null);
exports.PremiumReassignmentListener = PremiumReassignmentListener = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_service_1.PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool,
        event_bus_service_1.DomainEventBus])
], PremiumReassignmentListener);
//# sourceMappingURL=premium-reassignment.listener.js.map