-- Performance indexes and integrity constraints from stress test (2026-06-20)

-- Sequence for race-safe contract number generation
CREATE SEQUENCE IF NOT EXISTS contract_seq START 1000;

-- Prevent duplicate payments against the same obligation
CREATE UNIQUE INDEX IF NOT EXISTS payments_obligation_unique
  ON payments(obligation_id)
  WHERE obligation_id IS NOT NULL;

-- Composite index for vacancy query pattern (room occupancy by status/date)
CREATE INDEX IF NOT EXISTS contracts_room_status_dates
  ON contracts(room_id, status, start_date, end_date);

-- Company-scoped obligation lookups by status + due date (overdue dashboard queries)
CREATE INDEX IF NOT EXISTS payment_obligations_company_status_due
  ON payment_obligations(company_id, status, due_date);

-- Warning history per resident (compliance escalation query)
CREATE INDEX IF NOT EXISTS warnings_company_resident_created
  ON warnings(company_id, resident_id, created_at);

-- Contract status scans per company (dashboard counts)
CREATE INDEX IF NOT EXISTS contracts_status_company
  ON contracts(company_id, status);
