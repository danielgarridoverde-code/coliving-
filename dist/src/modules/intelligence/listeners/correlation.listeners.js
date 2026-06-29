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
exports.CorrelationListeners = void 0;
const common_1 = require("@nestjs/common");
const event_emitter_1 = require("@nestjs/event-emitter");
const pg_1 = require("pg");
const database_service_1 = require("../../../common/database/database.service");
const domain_events_1 = require("../../../common/events/domain-events");
const event_bus_service_1 = require("../../../common/events/event-bus.service");
const SYSTEM_ACTOR = { user_id: null, role: 'SYSTEM' };
/**
 * Concrete implementations of `correlation_rules` (D16). The full spec
 * describes a generic JSON `condition` evaluator over `causal_link_to`
 * tables; rather than `eval()`-ing arbitrary conditions (security risk)
 * this hardcodes the six rules from db/seeds/002_correlation_rules.sql.
 */
let CorrelationListeners = class CorrelationListeners {
    constructor(pool, bus) {
        this.pool = pool;
        this.bus = bus;
    }
    /**
     * "NOI Decline Diagnosis": NOI dropped >10% vs prior period.
     * "Payback Milestone Reached": cumulative_cash_flow >= total_initial_investment.
     */
    async onPeriodClosed(envelope) {
        const generatedInsightIds = [];
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const period = envelope.payload.period.slice(0, 8) + '01';
            const { rows: snapshots } = await client.query(`SELECT s.*, p.name AS property_name FROM financial_metric_snapshots s
           JOIN properties p ON p.id = s.scope_id
          WHERE s.company_id=$1 AND s.scope_type='PROPERTY' AND s.period=$2`, [envelope.company_id, period]);
            for (const snap of snapshots) {
                const { rows: prevRows } = await client.query(`SELECT noi FROM financial_metric_snapshots WHERE scope_type='PROPERTY' AND scope_id=$1 AND period < $2 ORDER BY period DESC LIMIT 1`, [snap.scope_id, period]);
                const prevNoi = prevRows[0] ? Number(prevRows[0].noi) : null;
                if (prevNoi !== null && prevNoi > 0 && Number(snap.noi) < prevNoi * 0.9) {
                    const pct = Math.round((1 - Number(snap.noi) / prevNoi) * 100);
                    generatedInsightIds.push(await this.insert(client, envelope.company_id, {
                        scope_type: 'PROPERTY', scope_id: snap.scope_id, category: 'FINANCIAL', severity: 'WARNING',
                        finding: `NOI for ${snap.property_name} dropped ${pct}% in ${period}`,
                        cause: `NOI fell from ${prevNoi} to ${snap.noi}`,
                        forecast: `At current trend, cash flow may turn negative within a few months`,
                        recommendation: `Review vacancies and unplanned CAPEX for ${snap.property_name}`,
                    }));
                }
                // "Value-Destroying Property Detection": 3 consecutive negative-cash-flow periods AND roi below portfolio average.
                if (Number(snap.cash_flow) < 0) {
                    const { rows: history } = await client.query(`SELECT cash_flow FROM financial_metric_snapshots WHERE scope_type='PROPERTY' AND scope_id=$1 AND period <= $2 ORDER BY period DESC LIMIT 3`, [snap.scope_id, period]);
                    const threeNegative = history.length === 3 && history.every((h) => Number(h.cash_flow) < 0);
                    if (threeNegative) {
                        const { rows: portfolioRows } = await client.query(`SELECT portfolio_roi FROM portfolio_snapshots WHERE company_id=$1 AND period=$2`, [envelope.company_id, period]);
                        const portfolioRoi = portfolioRows[0] ? Number(portfolioRows[0].portfolio_roi) : null;
                        if (portfolioRoi !== null && snap.roi !== null && Number(snap.roi) < portfolioRoi) {
                            const { rows: existing } = await client.query(`SELECT 1 FROM insights WHERE company_id=$1 AND scope_id=$2 AND status='OPEN' AND finding LIKE 'Value-destroying%' LIMIT 1`, [envelope.company_id, snap.scope_id]);
                            if (existing.length === 0) {
                                generatedInsightIds.push(await this.insert(client, envelope.company_id, {
                                    scope_type: 'PROPERTY', scope_id: snap.scope_id, category: 'FINANCIAL', severity: 'CRITICAL',
                                    finding: `Value-destroying property: ${snap.property_name} has had negative cash flow for 3 consecutive months and underperforms portfolio ROI`,
                                    cause: `NOI of ${snap.noi} insufficient to cover debt service of ${snap.debt_service}; ROI of ${snap.roi} below portfolio average of ${portfolioRoi}`,
                                    forecast: `Continuing at this trend, ${snap.property_name} will continue to drag down portfolio-wide ROI`,
                                    recommendation: `Run sale scenario analysis — compare realized gain/loss vs. continued holding`,
                                }));
                            }
                        }
                    }
                }
                if (snap.roi !== null && Number(snap.cumulative_cash_flow) >= 0 && snap.payback_progress !== null && Number(snap.payback_progress) >= 1) {
                    const { rows: existing } = await client.query(`SELECT 1 FROM insights WHERE company_id=$1 AND scope_id=$2 AND finding LIKE 'Payback%' LIMIT 1`, [envelope.company_id, snap.scope_id]);
                    if (existing.length === 0) {
                        generatedInsightIds.push(await this.insert(client, envelope.company_id, {
                            scope_type: 'PROPERTY', scope_id: snap.scope_id, category: 'FINANCIAL', severity: 'INFO',
                            finding: `Payback milestone reached for ${snap.property_name} as of ${period}`,
                            cause: `Cumulative cash flow of ${snap.cumulative_cash_flow} now covers the initial investment`,
                            forecast: `All future cash flow is net profit; ROI will accelerate`,
                            recommendation: `Evaluate refinance to unlock equity for next acquisition`,
                        }));
                    }
                }
            }
            await client.query('COMMIT');
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
        for (const insightId of generatedInsightIds) {
            await this.bus.publish(domain_events_1.DomainEvent.INSIGHT_GENERATED, envelope.company_id, { user_id: null, role: 'SYSTEM' }, {}, { insight_id: insightId });
        }
    }
    /** "Chronic Late Payment Pattern": resident overdue >=2 of last 3 obligations. */
    async onObligationOverdue(envelope) {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const { resident_id, contract_id } = envelope.context;
            const { rows: recentRows } = await client.query(`SELECT status FROM payment_obligations WHERE contract_id=$1 ORDER BY due_date DESC LIMIT 3`, [contract_id]);
            const overdueCount = recentRows.filter((r) => r.status === 'OVERDUE' || r.status === 'PARTIAL').length;
            if (overdueCount >= 2) {
                const { rows: residentRows } = await client.query(`SELECT u.first_name, u.last_name FROM residents r JOIN users u ON u.id=r.user_id WHERE r.id=$1`, [resident_id]);
                const residentName = residentRows[0] ? `${residentRows[0].first_name} ${residentRows[0].last_name}` : resident_id;
                const { rows: existing } = await client.query(`SELECT 1 FROM insights WHERE company_id=$1 AND scope_id=$2 AND status='OPEN' AND finding LIKE '%late%' LIMIT 1`, [envelope.company_id, resident_id]);
                if (existing.length === 0) {
                    const insightId = await this.insert(client, envelope.company_id, {
                        scope_type: 'RESIDENT', scope_id: resident_id, category: 'OPERATIONAL', severity: 'WARNING',
                        finding: `${residentName} has been late ${overdueCount} of last 3 payments`,
                        cause: `Pattern of late payment on contract ${contract_id}`,
                        forecast: `Risk of continued non-payment / potential non-renewal candidate`,
                        recommendation: `Flag for non-renewal review or propose a payment plan`,
                    });
                    await client.query(`INSERT INTO recommendations (company_id, insight_id, action_type, description, status)
             VALUES ($1,$2,'REVIEW_NON_RENEWAL',$3,'PENDING')`, [envelope.company_id, insightId, `Review ${residentName} (contract ${contract_id}) for non-renewal or payment plan`]);
                    await client.query('COMMIT');
                    await this.bus.publish(domain_events_1.DomainEvent.INSIGHT_GENERATED, envelope.company_id, { user_id: null, role: 'SYSTEM' }, { resident_id, contract_id }, { insight_id: insightId });
                    await this.bus.publish(domain_events_1.DomainEvent.RECOMMENDATION_ISSUED, envelope.company_id, { user_id: null, role: 'SYSTEM' }, { resident_id, contract_id }, { insight_id: insightId, action_type: 'REVIEW_NON_RENEWAL' });
                    return;
                }
            }
            await client.query('COMMIT');
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
    /** "Refinance / Acquisition Capacity": equity/market_value crosses an LTV threshold (default 0.5). */
    async onValuationUpdated(envelope) {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const propertyId = envelope.context.property_id;
            const { rows: latestSnap } = await client.query(`SELECT equity_value, market_value FROM financial_metric_snapshots
          WHERE scope_type='PROPERTY' AND scope_id=$1 ORDER BY period DESC LIMIT 1`, [propertyId]);
            const snap = latestSnap[0];
            if (!snap || !snap.market_value || Number(snap.market_value) === 0) {
                await client.query('COMMIT');
                return;
            }
            const { rows: settingRows } = await client.query(`SELECT value FROM settings WHERE company_id=$1 AND scope_type='COMPANY' AND key='intelligence.refinance_ltv_threshold'`, [envelope.company_id]);
            const threshold = settingRows[0] ? Number(settingRows[0].value) : 0.5;
            const equityRatio = Number(snap.equity_value) / Number(snap.market_value);
            let insightId = null;
            if (equityRatio >= threshold) {
                const { rows: existing } = await client.query(`SELECT 1 FROM insights WHERE company_id=$1 AND scope_id=$2 AND status='OPEN' AND finding LIKE 'Refinance%' LIMIT 1`, [envelope.company_id, propertyId]);
                if (existing.length === 0) {
                    const { rows: propRows } = await client.query(`SELECT name FROM properties WHERE id=$1`, [propertyId]);
                    const propertyName = propRows[0]?.name ?? propertyId;
                    insightId = await this.insert(client, envelope.company_id, {
                        scope_type: 'PROPERTY', scope_id: propertyId, category: 'FINANCIAL', severity: 'INFO',
                        finding: `${propertyName} equity has crossed the refinance threshold (${snap.equity_value})`,
                        cause: `Equity-to-value ratio of ${equityRatio.toFixed(2)} now exceeds the ${threshold} threshold`,
                        forecast: `Available capital of ~${snap.equity_value} could fund a new acquisition`,
                        recommendation: `Evaluate refinance to deploy capital into new acquisition`,
                    });
                }
            }
            await client.query('COMMIT');
            if (insightId) {
                await this.bus.publish(domain_events_1.DomainEvent.INSIGHT_GENERATED, envelope.company_id, SYSTEM_ACTOR, { property_id: propertyId }, { insight_id: insightId });
            }
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
    /** "Renewal Risk Early Warning": renewal window opened for a resident with >=1 prior level-2+ warning. */
    async onRenewalWindowOpened(envelope) {
        const client = await this.pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('SET LOCAL ROLE system_worker');
            const residentId = envelope.context.resident_id;
            const { rows: warningRows } = await client.query(`SELECT count(*) FROM warnings WHERE resident_id=$1 AND level >= 2`, [residentId]);
            const warningCount = Number(warningRows[0].count);
            let insightId = null;
            if (warningCount > 0) {
                const { rows: residentRows } = await client.query(`SELECT u.first_name, u.last_name, c.room_id FROM residents r
             JOIN users u ON u.id=r.user_id
             JOIN contracts c ON c.id=$2
            WHERE r.id=$1`, [residentId, envelope.payload.contract_id]);
                const resident = residentRows[0];
                const residentName = resident ? `${resident.first_name} ${resident.last_name}` : residentId;
                const { rows: existing } = await client.query(`SELECT 1 FROM insights WHERE company_id=$1 AND scope_id=$2 AND status='OPEN' AND finding LIKE '%renewal at%' LIMIT 1`, [envelope.company_id, residentId]);
                if (existing.length === 0) {
                    insightId = await this.insert(client, envelope.company_id, {
                        scope_type: 'RESIDENT', scope_id: residentId, category: 'OPERATIONAL', severity: 'WARNING',
                        finding: `${residentName}'s renewal opened with ${warningCount} prior level-2+ warning(s)`,
                        cause: `History of conduct warnings on file for ${residentName}`,
                        forecast: `Elevated non-renewal probability based on similar past cases`,
                        recommendation: `Proactively prepare vacancy/CRM pipeline for room ${resident?.room_id ?? ''} in parallel with renewal follow-up`,
                    });
                }
            }
            await client.query('COMMIT');
            if (insightId) {
                await this.bus.publish(domain_events_1.DomainEvent.INSIGHT_GENERATED, envelope.company_id, SYSTEM_ACTOR, { resident_id: residentId, contract_id: envelope.payload.contract_id }, { insight_id: insightId });
            }
        }
        catch (err) {
            await client.query('ROLLBACK');
            throw err;
        }
        finally {
            client.release();
        }
    }
    async insert(client, companyId, insight) {
        const { rows } = await client.query(`INSERT INTO insights (company_id, scope_type, scope_id, category, finding, cause, forecast, recommendation, severity, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'OPEN') RETURNING id`, [companyId, insight.scope_type, insight.scope_id, insight.category, insight.finding, insight.cause, insight.forecast, insight.recommendation, insight.severity]);
        return rows[0].id;
    }
};
exports.CorrelationListeners = CorrelationListeners;
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.PERIOD_CLOSED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CorrelationListeners.prototype, "onPeriodClosed", null);
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.PAYMENT_OBLIGATION_OVERDUE),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CorrelationListeners.prototype, "onObligationOverdue", null);
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.VALUATION_UPDATED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CorrelationListeners.prototype, "onValuationUpdated", null);
__decorate([
    (0, event_emitter_1.OnEvent)(domain_events_1.DomainEvent.RENEWAL_WINDOW_OPENED),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CorrelationListeners.prototype, "onRenewalWindowOpened", null);
exports.CorrelationListeners = CorrelationListeners = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(database_service_1.PG_POOL)),
    __metadata("design:paramtypes", [pg_1.Pool,
        event_bus_service_1.DomainEventBus])
], CorrelationListeners);
//# sourceMappingURL=correlation.listeners.js.map