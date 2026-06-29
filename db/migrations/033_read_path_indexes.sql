-- Read-path indexes for multi-tenant list operations not covered by 031/032.
-- 032_company_id_indexes.sql already defines idx_payments_company_date and
-- idx_tickets_company_status_created; this migration adds the remaining gaps.

-- payments: contract-scoped listPayments (cursor pagination with contractId filter)
CREATE INDEX IF NOT EXISTS payments_company_contract_date
  ON payments(company_id, contract_id, payment_date DESC);

-- deposits: listDeposits by company + optional status (company_id now in WHERE clause)
CREATE INDEX IF NOT EXISTS deposits_company_status_created
  ON deposits(company_id, status, created_at DESC);

-- penalties: listPenalties by company + optional status
CREATE INDEX IF NOT EXISTS penalties_company_status_created
  ON penalties(company_id, status, created_at DESC);

-- expenses: listExpenses without property filter (company + date desc, LIMIT 100)
CREATE INDEX IF NOT EXISTS expenses_company_date
  ON expenses(company_id, expense_date DESC);

-- tickets: SLA sweep (hourly cron, system_worker = no company_id filter).
-- Partial index covers only open tickets, matching the UPDATE WHERE clause exactly.
-- Distinct from 032's idx_tickets_company_status_created (that serves tenant endpoints).
CREATE INDEX IF NOT EXISTS tickets_sla_sweep
  ON tickets(status, priority, created_at)
  WHERE status NOT IN ('RESOLVED', 'CLOSED');
