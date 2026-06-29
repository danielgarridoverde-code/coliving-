-- B-018/B-019: Composite company_id indexes for all high-volume list endpoints.
-- Previously these queries relied on RLS predicate pushdown alone; now every
-- listX method pushes company_id as the mandatory first WHERE clause, so the
-- planner can seek directly to the tenant's rows rather than scanning the table.

-- payments: listPayments now always filters on company_id
CREATE INDEX IF NOT EXISTS idx_payments_company_date
  ON payments(company_id, payment_date DESC);

-- tickets: listTickets now always filters on company_id
CREATE INDEX IF NOT EXISTS idx_tickets_company_status_created
  ON tickets(company_id, status, created_at DESC);

-- contracts: leasing.list() now always filters on company_id
CREATE INDEX IF NOT EXISTS idx_contracts_company_status
  ON contracts(company_id, status, created_at DESC);

-- warnings: listWarnings now always filters on company_id
CREATE INDEX IF NOT EXISTS idx_warnings_company_resident_created
  ON warnings(company_id, resident_id, created_at DESC);

-- vacancies: list() now always filters on company_id
CREATE INDEX IF NOT EXISTS idx_vacancies_company_status
  ON vacancies(company_id, status, created_at DESC);

-- reservations: listReservations now always filters on company_id
CREATE INDEX IF NOT EXISTS idx_reservations_company_start
  ON reservations(company_id, start_time DESC);

-- portfolio_snapshots: getPortfolioSnapshots now always filters on company_id
CREATE INDEX IF NOT EXISTS idx_portfolio_snapshots_company_period
  ON portfolio_snapshots(company_id, period);

-- forecasts: listForecasts now always filters on company_id
CREATE INDEX IF NOT EXISTS idx_forecasts_company_period
  ON forecasts(company_id, period);

-- workflow_instances: listWorkflowInstances now always filters on company_id
CREATE INDEX IF NOT EXISTS idx_workflow_instances_company_status
  ON workflow_instances(company_id, status, started_at DESC);
