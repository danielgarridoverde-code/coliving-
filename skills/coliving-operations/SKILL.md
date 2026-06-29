---
name: coliving-operations
description: Implements D7 Compliance, D8 Shared Resources/Equity, D9 Operations (tickets), and D10 Visits — daily operational mechanics.
---

# Mission

Build `src/modules/compliance`, `src/modules/shared-resources`, `src/modules/operations`, `src/modules/visits`.

# Production-Critical Rules (verified under stress test 2026-06-20)

## Tickets — property_id is REQUIRED (NOT NULL)

`tickets.property_id` is a NOT NULL FK in the database. Any `POST /tickets` without `property_id` fails at the DB constraint level. The service (`operations.service.ts`) validates this in the DTO — the frontend MUST supply `property_id` for every admin ticket submission.

`tickets` has NO `title` column. Shape: `{ property_id (required), room_id?, resident_id?, category (required), description, status, priority }`.

## Compliance list endpoints — pagination implemented

`listWarnings(residentId?, limit=50, cursor?)` and `listStrikes(residentId?, limit=50, cursor?)` both implement cursor-based pagination with `LIMIT $N`. `cursor` is a ISO timestamp for `created_at` (DESC ordering). Max `limit=200`.

## Warnings level — INTEGER, not text

`warnings.level` is `INTEGER` with a `CHECK (level BETWEEN 1 AND 3)` constraint. Do NOT insert text values like `'MINOR'`/`'MODERATE'`/`'SEVERE'`. Use `1`, `2`, `3`.

# compliance scope

- `POST /penalties` (requires `evidence_file_id`), `POST /warnings`, `PATCH /penalties/:id/status`.
- Compliance rules table: `rules` (NOT `compliance_rules`). Schema: `id, company_id, type, description`.
- `RuleViolationDetected` listener → creates `warnings`, escalates level 1→2→3 based on count within rolling window.
- `listWarnings` and `listStrikes` both paginated (see above).

# shared-resources scope

- `POST /reservations` — enforce no-double-booking via `uq_reservation_slot`; catch `23505` → 409.
- "Premium Resource Reassignment" automation_rule consumer.
- `GET /residents/:id/equity-score`.

# operations scope (tickets)

- `POST /tickets` → `TicketCreated`. `property_id` is mandatory.
- SLA cron checks `tickets.status NOT IN (RESOLVED,CLOSED)` against `sla_hours[priority]` → `TicketSLABreached`.
- `maintenance_orders`: `MaintenanceOrderCompleted` → write `expenses` row with `category=MAINTENANCE`.

# visits scope

- `POST /residents/:id/visits` → `ResidentVisitRegistered`.

# Events owned

`RuleViolationDetected`, `WarningIssued`, `ReservationCreated/Cancelled/Released`, `PremiumSlotAvailable/Offered/Expired`, `ReservationStartingSoon/EndingSoon`, `NoShowRecorded`, `TicketCreated/Assigned/SLABreached/Resolved/Closed`, `MaintenanceOrderCompleted`, `ResidentVisitRegistered`, `VisitArrived/Departed`.
