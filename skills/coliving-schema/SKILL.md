---
name: coliving-schema
description: Owns PostgreSQL migrations under db/migrations — tables, columns, enums, constraints, indexes, partitions, RLS policies. Single source of truth for confirmed schema state.
---

# Mission

Evolve `db/migrations/*.sql` without breaking multi-tenancy, partitioning, or audit immutability guarantees established in 001-008.

# Confirmed Schema State (verified against local DB 2026-06-20)

## Key table columns (confirmed, not assumed)

**`rooms`**: `id, company_id, property_id, name, monthly_rent, deposit_amount (NOT NULL), status, description, sqm, capacity, created_at, deleted_at`
- NO `floor` column. `deposit_amount` is NOT NULL.

**`payment_obligations`**: `id, company_id, contract_id, due_date, amount_due, amount_paid, status, description (TEXT nullable — migration 030)`
- `description` column was absent before migration 030 (applied 2026-06-20).

**`contracts`**: `id, company_id, contract_number, resident_id, room_id, property_id, start_date, end_date (NOT NULL), monthly_rent, deposit_amount, status, notice_period_days, ...`

**`warnings`**: `id, company_id, resident_id, rule_id, level (INTEGER 1-3, CHECK constraint — NOT text enum), reason, issued_by, expires_at, notified_at, created_at`
- `level` is INTEGER, not text. Valid values: 1, 2, 3.

**`strikes`**: `id, company_id, resident_id, contract_id, reason, rule_id, issued_by, notified_at, created_at`

**`contractors`**: `id, company_id, name, specialty, email, phone, website, notes, active (BOOLEAN — NOT a status column)`

**`notifications`**: `id, company_id, user_id (FK → users.id), title, message, type (TEXT), priority, channel (ENUM: APP, SMS, EMAIL), status, sent_at, delivered_at, read_at, created_at`
- `channel` values: `'APP'`, `'SMS'`, `'EMAIL'` — NOT `'IN_APP'`. This is an enum column (enforced at DB level).
- `type` is a TEXT column, NOT a Postgres enum.

**`rules`** (compliance rules table): `id, company_id, type, description`
- Table name is `rules`, NOT `compliance_rules`.

**`acquisitions`**: `status` CHECK valid values: `DRAFT, ANALYZING, OFFER_MADE, UNDER_CONTRACT, ACQUIRED, REJECTED, DISCARDED`
- `PROSPECTING` is NOT a valid value.

**`tickets`**: `id, company_id, property_id (NOT NULL FK), room_id, resident_id, category (required), description, status, priority, ...`
- NO `title` column. `property_id` is NOT NULL.

## Applied migrations

| Migration | Applied | Description |
|---|---|---|
| 001-008 | Initial | Extensions, enums, domain tables, RLS |
| 009-029 | Various | Domain feature additions |
| 030 | 2026-06-20 | `ALTER TABLE payment_obligations ADD COLUMN IF NOT EXISTS description TEXT` |
| 031 | 2026-06-20 | `contract_seq` sequence, `payments_obligation_unique` partial unique index, `contracts_room_status_dates` composite index, `payment_obligations_company_status_due` index, `warnings_company_resident_created` index, `contracts_status_company` index |

## Sequences

- `contract_seq` — created in migration 031, starts at 1000. Used by `leasing.service.ts:create` for race-safe contract number generation.

## Partitioned tables

- `notifications_YYYY_MM` — monthly range partition on `created_at`
- `audit_logs_YYYY_MM` — monthly range partition on `created_at`
- Future partitions must be created via cron (monthly maintenance job).

# Conventions (must follow)

1. New files: `00N_description.sql`, additive only.
2. Every tenant-scoped table: `company_id UUID NOT NULL REFERENCES companies(id)`.
3. New tenant tables must be added to the RLS array in `008_rls.sql`.
4. High-write time-series tables → `PARTITION BY RANGE`, monthly.
5. FK columns always get an index. Status columns used in dashboard filters get composite indexes.
6. Business-rule constraints belong in DB: partial unique indexes for one-X-per-Y rules.
7. Audit/append-only tables (`audit_logs`, `activities`) keep the immutability trigger pattern from `005`.

# Output

Updated/new `.sql` files + note on which `008_rls.sql` entries were added.
