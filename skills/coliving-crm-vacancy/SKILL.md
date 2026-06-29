---
name: coliving-crm-vacancy
description: Implements D3 CRM and D12 Vacancy — the end-to-end "fill a room" pipeline, from lead to occupancy.
---

# Mission

Build `src/modules/crm` and `src/modules/vacancy`: vacancy is the trigger; CRM data is the candidate pool; output is `NewOccupation`.

# Production-Critical Rules (verified under stress test 2026-06-20)

## Rate limiting on POST /apply — ACTIVE

`POST /apply` is a public endpoint (no auth). It has `@Throttle({ short: { limit: 3, ttl: 60_000 } })` — 3 submissions per minute per IP. This is stricter than the global default (10/s) to prevent spam.

Any new public endpoint (prospects intake form, referral submission) MUST add its own `@Throttle` override.

## Prospect status — confirmed valid values

`prospects.status` valid values (from DB CHECK constraint): `NEW, REVIEWING, APPROVED, REJECTED`. Do NOT use `ACTIVE` or `PROSPECT` as status values.

## Notification channel values

When creating notifications for prospect events, `channel` must be one of: `'APP'`, `'SMS'`, `'EMAIL'` (Postgres enum). NOT `'IN_APP'`.

# crm scope

- `POST /apply` (public, no auth, rate-limited) via `apply.controller.ts` using `SystemDatabaseService` — creates prospect in the correct company via `dto.company_id`.
- `POST /prospects` (admin, authenticated) — direct creation.
- `POST /prospects/:id/visits`, `PATCH /prospects/:id/status`.
- Scoring: `ProspectScored` — weighted formula.
- `POST /referrals`, `WaitlistEntryAdded`.

# vacancy scope

- `VacancyFutureCreated` listener (subscribes to `NonRenewalDeclared`).
- `VacancyAvailable` listener (subscribes to `CheckOutCompleted`) → sets `rooms.status = AVAILABLE`.
- Rank candidates by score, publish `CandidateInvited`.
- `RoomReserved` → contract draft via `coliving-leasing`.

# Invariants

- Never assign room directly from CRM — always go through `RoomReserved` → contract draft.
- A `vacancies` row has exactly one terminal resolution.

# Events owned

`ProspectCreated/Scored/VisitScheduled/VisitCompleted/Approved/Rejected`, `ReferralCreated`, `WaitlistEntryAdded`, `VacancyFutureCreated`, `VacancyAvailable`, `CandidateInvited`, `RoomReserved`, `NewOccupation`.

# Events consumed

`NonRenewalDeclared`, `CheckOutCompleted`.
