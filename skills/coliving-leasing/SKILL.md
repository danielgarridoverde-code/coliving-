---
name: coliving-leasing
description: Implements D4 Leasing (contracts, renewals, check-in/out) and D5 Residency — the most stateful part of the operational spine.
---

# Mission

Build out `src/modules/leasing` and `src/modules/residency`, implementing the contract lifecycle and renewal pipeline per the Domain Model.

# Production-Critical Rules (verified under stress test 2026-06-20)

## Contract number generation — MANDATORY sequence

`contract_number` MUST use the `contract_seq` PostgreSQL sequence — NOT `C-${Date.now()}`.

```typescript
// CORRECT
const { rows: seqRows } = await client.query(`SELECT nextval('contract_seq')::text AS n`);
const contractNumber = `C-${seqRows[0].n}`;

// WRONG — collides at >1 request/millisecond under burst load
const contractNumber = `C-${Date.now()}`;
```

`contract_seq` starts at 1000 (migration 031, applied 2026-06-20). This is the implementation in `leasing.service.ts:create`.

## Unique constraint handling

The DB enforces `uq_one_active_contract_room` (one ACTIVE/SIGNED contract per room). When a duplicate is attempted, Postgres returns error code `23505`. Until the global exception filter is created (`coliving-api` skill), catch this inline:

```typescript
try {
  // INSERT INTO contracts ...
} catch (e: any) {
  if (e.code === '23505') throw new ConflictException('Room already has an active contract');
  throw e;
}
```

# Reference implementation

`src/modules/leasing/leasing.service.ts` — every state transition runs inside `db.withTenantClient`, mutates `contracts`, and publishes the matching `DomainEvent`.

# Remaining work in scope

1. **Renewal pipeline**: `POST /contracts/:id/renew`, `GET /contracts/:id/renewal-process`, listener for `RenewalWindowOpened`.
2. **Check-in/out**: `POST /contracts/:id/checkin` / `/checkout` — write `check_ins`/`check_outs`, publish `CheckInCompleted`/`CheckOutCompleted`.
3. **Residency module**: `GET /residents/:id` expediente — aggregate read across contracts, payments, penalties, tickets.

# Invariants

- One ACTIVE contract per room — enforced by `uq_one_active_contract_room` partial unique index.
- Contracts are append-only once ACTIVE — never UPDATE an active contract's terms.
- Contract `end_date` is NOT NULL (NOT a nullable column) — always required at creation.

# Events owned

`ContractGenerated`, `ContractSent`, `ContractSigned`, `ContractActivated`, `RenewalWindowOpened`, `ResidentRenewalResponseReceived`, `RenewalApproved`, `RenewalRejected`, `NonRenewalDeclared`, `CheckInCompleted`, `CheckOutCompleted`, `ResidentActivated`, `ResidentEgressed`.
