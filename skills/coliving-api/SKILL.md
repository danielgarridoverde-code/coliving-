---
name: coliving-api
description: Cross-cutting API conventions — DTOs, pagination, error shapes, rate limiting, pool config, slow-query monitoring. Used alongside any domain skill when adding endpoints.
---

# Mission

Keep all `/api/v1/*` endpoints consistent regardless of which domain skill implemented them.

# Production-Critical Rules (verified under stress test 2026-06-20)

## Pool configuration — MANDATORY

`src/common/database/database.module.ts` MUST include pool limits or the service collapses at >10 concurrent writes:

```typescript
new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 50,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
})
```

Default `max=10` (pg's implicit default) causes total event-loop deadlock under normal multi-admin load. Verified: 90+ concurrent requests → `await pool.connect()` queue never drains → backend irrecoverable without restart.

## Rate limiting — installed and active

`@nestjs/throttler@5` is installed. `ThrottlerModule` is configured in `app.module.ts` as `APP_GUARD`:
- Default: 10 req/1s (`short`), 100 req/60s (`long`) — all routes
- Login `POST /auth/login`: `@Throttle({ short: { limit: 5, ttl: 60_000 } })` — 5 per minute
- Apply `POST /apply`: `@Throttle({ short: { limit: 3, ttl: 60_000 } })` — 3 per minute

When adding a new public (unauthenticated) endpoint, always add a stricter `@Throttle` override.

## Slow-query monitoring — active

`SlowQueryInterceptor` is registered globally in `main.ts`. Logs `WARN` for any request > 500ms. Add it to any new app via `app.useGlobalInterceptors(new SlowQueryInterceptor())`.

## Postgres exception filter (PENDING — not yet created)

Need `src/common/filters/postgres-exception.filter.ts` that maps:
- `23505` → `ConflictException` (unique constraint — `uq_one_active_contract_room`, `uq_reservation_slot`, `payments_obligation_unique`)
- `23503` → `UnprocessableEntityException` (foreign key violation)
- `23514` → `BadRequestException` (check constraint — e.g. `warnings.level CHECK (1–3)`)

Until this filter exists, unique violations surface as 500 Internal Server Error.

# Conventions

1. **Routing**: `api/v1/<resource>` per the API Architecture table. Controllers in `src/modules/<domain>/<domain>.controller.ts`.
2. **DTOs**: `dto/` folder per module with `class-validator` decorators + global `ValidationPipe` (already in `main.ts`).
3. **Pagination**: list endpoints accept `?cursor=&limit=` (default `limit=50`, max `200`). Pagination is **implemented** in `listObligations`, `listPayments`, `listWarnings`, `listStrikes`. New list endpoints must follow the same pattern: `LIMIT $N` param, cursor via timestamp or UUID comparison.
4. **Errors**: catch Postgres `23505` → return `ConflictException` (until the filter is in place, do this inline). Never let constraint violations reach the client as 500.
5. **Auth**: every controller protected by `TenantMiddleware` in `app.module.ts`. Public routes (`@Public()`) skip tenant extraction — must have explicit `@Throttle` override.
6. **Analytical endpoints**: `getFinancialOverview` uses live joins (acceptable for year-view since snapshots may lag). Snapshot-table reads remain the target for `/reports/*` and `/portfolio/*`.
7. **OpenAPI**: once endpoints stabilize, add `@nestjs/swagger`.

# When to use this skill

Pull in alongside any domain skill when adding or modifying controllers.
