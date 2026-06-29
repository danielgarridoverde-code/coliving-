-- RLS coverage for tables without a direct company_id column, scoped via FK join
-- to a parent table that is part of the tenant_isolation set (008_rls.sql).

ALTER TABLE exclusive_resources ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON exclusive_resources
  USING (EXISTS (
    SELECT 1 FROM rooms r WHERE r.id = exclusive_resources.room_id
      AND r.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM rooms r WHERE r.id = exclusive_resources.room_id
      AND r.company_id = current_setting('app.company_id')::uuid
  ));

ALTER TABLE prospect_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON prospect_visits
  USING (EXISTS (
    SELECT 1 FROM prospects p WHERE p.id = prospect_visits.prospect_id
      AND p.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM prospects p WHERE p.id = prospect_visits.prospect_id
      AND p.company_id = current_setting('app.company_id')::uuid
  ));

ALTER TABLE renewal_processes ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON renewal_processes
  USING (EXISTS (
    SELECT 1 FROM contracts c WHERE c.id = renewal_processes.contract_id
      AND c.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM contracts c WHERE c.id = renewal_processes.contract_id
      AND c.company_id = current_setting('app.company_id')::uuid
  ));
