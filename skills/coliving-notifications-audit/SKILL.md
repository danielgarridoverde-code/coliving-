---
name: coliving-notifications-audit
description: Implements D11 Notifications and D13 Audit/Files — universal subscribers every domain depends on.
---

# Mission

`AuditModule` is already implemented as the guaranteed event-bus subscriber. Remaining scope: the **notifications dispatcher** and **files** module.

# Production-Critical Rules (verified under stress test 2026-06-20)

## notifications.channel — ENUM with exact values

`notifications.channel` is a Postgres enum. Valid values are EXACTLY:
- `'APP'`
- `'SMS'`
- `'EMAIL'`

NOT `'IN_APP'` — inserting `'IN_APP'` raises `invalid input value for enum notification_channel`. Always use the three-value set above.

## notifications.type — TEXT (not enum)

`notifications.type` is a plain TEXT column, NOT a Postgres enum. Free-form string (e.g. `'PAYMENT_DUE'`, `'CONTRACT_SIGNED'`).

## Partition table naming

Monthly partitions follow: `notifications_{YYYY}_{MM}`, `audit_logs_{YYYY}_{MM}`. Example: `notifications_2026_06`.

When inserting notifications, always check that the current month's partition exists. The monthly maintenance cron must create both `notifications` and `audit_logs` partitions for the upcoming month.

## notifications schema

```
id, company_id, user_id (FK → users.id), title, message,
type (TEXT), priority (ENUM: CRITICAL/HIGH/NORMAL/LOW),
channel (ENUM: APP/SMS/EMAIL), status,
sent_at, delivered_at, read_at, created_at
```

`user_id` references `users.id` directly (not `residents.id`). Look up the user from the resident or contract context before inserting.

# notifications scope

- `@OnEvent('*')` listener maps `DomainEvent` types → notification templates + channel/priority:
  - `priority=CRITICAL` → `[APP, SMS, EMAIL]`
  - `priority=HIGH` → `[APP, EMAIL]`
  - default → `[APP]`
- Insert into `notifications` (current month partition).
- `PATCH /notifications/:id/read` → sets `read_at`.
- Retry cron: `status=FAILED` rows retried with backoff.

# files scope

- `POST /files` (multipart upload → store URL, insert `files` row).
- `GET /files?entity_type=&entity_id=` for evidence retrieval.

# Conventions

- Never write to `audit_logs` directly — `AuditService.recordFromEvent` covers all published events.
- Partition maintenance: scheduled job creates next month's partitions for `notifications`, `audit_logs`, `activities`, and finance partitioned tables.

# Events consumed

All (`'*'`) — filtered by priority for channel selection.
