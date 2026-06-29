# COLIVING

Operations engine + financial intelligence engine for coliving property management.

## Structure

- `db/migrations/` — PostgreSQL schema (16 domains, multi-tenant RLS, partitioning). Run with `node-pg-migrate` or `psql -f` in order 001-008.
- `db/seeds/` — `automation_rules` and `correlation_rules` seed data (run after migrations, substitute `:company_id`).
- `src/common/` — cross-cutting infrastructure:
  - `database/` — tenant-scoped Postgres client (RLS via `SET LOCAL app.company_id`)
  - `tenancy/` — JWT-derived tenant context + middleware
  - `events/` — `DomainEventBus` + `DomainEvent` enum (canonical event catalog)
- `src/modules/` — one NestJS module per domain (D1-D16). `leasing/` and `finance-ops/` are implemented as reference examples showing the publish/subscribe pattern (`ContractActivated` → `PaymentObligationCreated`). The remaining 15 are scaffolded stubs.

## Local setup

```bash
docker compose up -d
cp .env.example .env
npm install
npm run migrate:up
psql $DATABASE_URL -v company_id="'<uuid>'" -f db/seeds/001_automation_rules.sql
psql $DATABASE_URL -v company_id="'<uuid>'" -f db/seeds/002_correlation_rules.sql
npm run start:dev
```

## Architecture references

This repo implements the design from the domain analysis: Domain Model → ERD → PostgreSQL Schema → Event Model → Automation/Correlation Rules → this scaffold. Next steps per the roadmap: Skills → API completion → UI.
