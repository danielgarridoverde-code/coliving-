---
name: coliving-finance
description: Implements D6 Finance (operational + investment) and D16 Decision Intelligence. Owns payments, obligations, expenses, analytics queries, and snapshot computation.
---

# Mission

Build `src/modules/finance-ops`, `src/modules/investment`, `src/modules/analytics`, and `src/modules/intelligence`. This is the financial half of the operational spine — must be precise, traceable, and race-condition-free.

# Production-Critical Rules (verified under stress test 2026-06-20)

## Payment double-booking — MANDATORY SELECT FOR UPDATE

`recordPayment` in `finance-ops.service.ts` MUST lock the obligation row before updating:

```typescript
// Lock first — prevents two concurrent payments from both seeing PENDING
await client.query(`SELECT id FROM payment_obligations WHERE id=$1 FOR UPDATE`, [dto.obligation_id]);
// Then update
await client.query(`UPDATE payment_obligations SET amount_paid = amount_paid + $2 ...`, [id, amount]);
```

Without the lock: two concurrent `POST /payments` for the same obligation both read `amount_paid=0`, both compute `PENDING→PAID`, resulting in double-payment. The partial unique index `payments_obligation_unique` provides a final defense but the FOR UPDATE is the correct prevention.

## Analytics — NO correlated subqueries

`getFinancialOverview` and `getPropertyRoomsBreakdown` previously used `NOT EXISTS (SELECT 1 FROM contracts ...)` per row per month — O(rooms × months) subquery. At 100 rooms × 12 months = 1,200 subqueries per request, catastrophic under concurrent load.

**Fixed**: use a pre-aggregated `occupied_room_months` CTE:

```sql
occ AS (
  SELECT DISTINCT c.room_id,
         DATE_TRUNC('month', gs)::date AS month
  FROM contracts c,
    LATERAL generate_series(
      DATE_TRUNC('month', c.start_date::timestamptz),
      DATE_TRUNC('month', COALESCE(c.end_date, make_date($1::int, 12, 31))::timestamptz),
      '1 month'::interval
    ) AS gs
  WHERE c.status IN ('ACTIVE','SIGNED')
)
-- Then LEFT JOIN occ instead of NOT EXISTS
```

Never use correlated subqueries inside CTEs that loop over rooms × months. Always pre-aggregate then JOIN.

## Migration history

- **Migration 030** (applied 2026-06-20): `ALTER TABLE payment_obligations ADD COLUMN IF NOT EXISTS description TEXT;`
- **Migration 031** (applied 2026-06-20): `contract_seq` sequence, `payments_obligation_unique` partial unique index, performance indexes on `contracts` and `payment_obligations`.

# finance-ops scope

- `POST /payments` — record payment, lock obligation with `SELECT ... FOR UPDATE`, update `payment_obligations.amount_paid/status`, write `incomes` row, publish `PaymentReceived` + `IncomeRecorded`.
- `createObligation` — `description` field is TEXT nullable (migration 030 applied). SQL: `INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, description, status) VALUES (...)`.
- Pagination on list endpoints: `listObligations(contractId?, status?, limit=50, cursor?)`, `listPayments(contractId?, limit=50, cursor?)` — both implemented with LIMIT + cursor-based pagination.
- Cron-driven: `PaymentDueReminder` (T-7/3/1/0), `PaymentObligationOverdue` (→ `PenaltyCreated MORA`).
- `POST /expenses`, `/deposits`, `/penalties`.

# investment scope

- CRUD for `property_acquisitions`, `capex_entries`, `financing_arrangements`, `property_valuations`, `sale_scenarios`.
- `acquisitions.status` CHECK valid values: `DRAFT, ANALYZING, OFFER_MADE, UNDER_CONTRACT, ACQUIRED, REJECTED, DISCARDED` (NOT PROSPECTING).

# analytics scope — dual strategy

- `getPortfolioSnapshots`, `getPropertyReport`, `getRoomReport` → read from `financial_metric_snapshots` / `portfolio_snapshots` (event-driven, written by `PeriodClosedListener`).
- `getFinancialOverview(year)` → live computation from `incomes + expenses + payment_obligations + rooms` (acceptable: year-view, not per-request hot path). Uses pre-aggregated CTE, NOT correlated subqueries.
- `getPropertyRoomsBreakdown(propertyId, year)` → live, same pattern.

# intelligence scope

- `correlation_rules` evaluator: on `PeriodClosed`, evaluate JSON `condition` against relevant tables.
- `insights` → `recommendations` → `tasks` or auto-executable action.

# Events owned

`PaymentObligationCreated/Overdue`, `PaymentReceived`, `IncomeRecorded`, `ExpenseRecorded`, `DepositReceived/Settled`, `PenaltyCreated/Resolved`, `PropertyAcquired`, `CapexRecorded`, `FinancingOriginated/Refinanced`, `ValuationUpdated`, `PeriodClosed`, `InsightGenerated`, `ForecastUpdated`, `RecommendationIssued/Applied`.
