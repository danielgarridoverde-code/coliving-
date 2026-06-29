-- Add dashboard-specific columns to financial_metric_snapshots so
-- getFinancialOverview can read from pre-computed snapshots instead of
-- scanning live incomes/expenses/payment_obligations on every request.
--
-- pending_income  : outstanding obligation amount due in this period.
-- vacancy_loss    : potential rent revenue lost to vacant rooms.
-- is_preliminary  : true while the period is still open (hourly refresh),
--                   false once PeriodClosedListener writes the definitive close.
ALTER TABLE financial_metric_snapshots
  ADD COLUMN IF NOT EXISTS pending_income NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS vacancy_loss   NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS is_preliminary BOOLEAN NOT NULL DEFAULT false;

-- Partial covering index for getFinancialOverview:
-- filters to PROPERTY rows only, supports (company_id, period) seeks.
-- Complements idx_financial_metric_snapshots_company_scope (033) which
-- is non-partial and serves the per-property/room report endpoints.
CREATE INDEX IF NOT EXISTS idx_fms_company_property_period
  ON financial_metric_snapshots(company_id, period)
  WHERE scope_type = 'PROPERTY';
