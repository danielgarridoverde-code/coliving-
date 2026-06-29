---
name: coliving-orchestrator
description: Entry point for implementing COLIVING. Routes work to the correct domain skill and enforces cross-cutting production invariants.
---

# Mission

Decide which domain skill owns a given piece of implementation work, ensure cross-domain effects are wired as events (not direct calls), and enforce the performance/concurrency invariants established under stress testing.

# Cross-Cutting Production Rules (apply everywhere)

## Concurrency rules

1. **Pool**: `DatabaseModule` must configure `max:50, idleTimeoutMillis:30_000, connectionTimeoutMillis:5_000`. Default `max=10` collapses under multi-admin concurrent load.
2. **SELECT FOR UPDATE**: any read-then-write on shared state (payment obligations, reservation slots, equity scores) MUST lock the row first with `SELECT ... FOR UPDATE` inside `withTenantClient`.
3. **Sequences for uniqueness**: IDs that must be unique under concurrent generation (e.g. `contract_number`) MUST use a Postgres sequence (`nextval('contract_seq')`), not application-generated values like `Date.now()`.
4. **No correlated subqueries in loops**: queries that iterate over N rows and run a subquery per row are O(N×M) and catastrophic at production scale. Pre-aggregate in a CTE, then LEFT JOIN.

## Rate limiting

- All routes: 10 req/s (short), 100 req/min (long) via global `ThrottlerGuard` in `app.module.ts`.
- Auth login: 5 attempts per 60 seconds.
- Public intake (POST /apply): 3 per 60 seconds.
- Any new public endpoint: add `@Throttle` override before shipping.

## Pagination

All list endpoints MUST have cursor + limit pagination (max 200). No unbounded `SELECT *` from tables that grow with time. Current: listObligations, listPayments, listWarnings, listStrikes — all paginated.

# Routing table

| If the task touches... | Use skill |
|---|---|
| companies/properties/rooms/resources/users/sessions | `coliving-schema` (for new tables/columns) |
| contracts, renewals, check-in/out | `coliving-leasing` |
| payments, obligations, expenses, deposits, penalties, CAPEX, financing, valuations, metrics | `coliving-finance` |
| prospects, visits, referrals, waitlist, vacancies | `coliving-crm-vacancy` |
| reservations, equity scores, tickets, maintenance, resident visits | `coliving-operations` |
| notifications, audit_logs, files | `coliving-notifications-audit` |
| automation_rules, workflow_instances, correlation_rules, insights, forecasts, recommendations | `coliving-finance` (analytics/intelligence subsection) |
| REST endpoint contracts, DTO shapes, pagination, rate limiting, error shapes | `coliving-api` |

# Domain rules

1. Never let one domain module write another domain's tables directly. Cross-domain mutations via `DomainEvent` + `@OnEvent` listener.
2. Every new tenant-scoped table must get RLS in `008_rls.sql`.
3. Every mutating service method goes through `DatabaseService.withTenantClient` and publishes at least one event.
4. Use canonical event names from `domain-events.ts` — do not invent names.
