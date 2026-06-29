-- Extends 012_rls_fk_join_gap.sql's single-hop FK-join RLS pattern to the
-- remaining tables in the same structural class (no company_id column,
-- tenant ownership inherited via a single NOT NULL FK to a company_id-bearing
-- parent table from the 008_rls.sql tenant_isolation set).

ALTER TABLE maintenance_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON maintenance_orders
  USING (EXISTS (
    SELECT 1 FROM tickets t WHERE t.id = maintenance_orders.ticket_id
      AND t.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM tickets t WHERE t.id = maintenance_orders.ticket_id
      AND t.company_id = current_setting('app.company_id')::uuid
  ));

ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON referrals
  USING (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = referrals.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = referrals.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ));

ALTER TABLE waitlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON waitlist
  USING (EXISTS (
    SELECT 1 FROM prospects p WHERE p.id = waitlist.prospect_id
      AND p.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM prospects p WHERE p.id = waitlist.prospect_id
      AND p.company_id = current_setting('app.company_id')::uuid
  ));

ALTER TABLE warnings ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON warnings
  USING (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = warnings.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = warnings.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ));

ALTER TABLE equity_scores ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON equity_scores
  USING (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = equity_scores.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = equity_scores.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ));

ALTER TABLE resident_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON resident_visits
  USING (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = resident_visits.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = resident_visits.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ));

ALTER TABLE check_ins ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON check_ins
  USING (EXISTS (
    SELECT 1 FROM contracts c WHERE c.id = check_ins.contract_id
      AND c.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM contracts c WHERE c.id = check_ins.contract_id
      AND c.company_id = current_setting('app.company_id')::uuid
  ));

ALTER TABLE check_outs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON check_outs
  USING (EXISTS (
    SELECT 1 FROM contracts c WHERE c.id = check_outs.contract_id
      AND c.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM contracts c WHERE c.id = check_outs.contract_id
      AND c.company_id = current_setting('app.company_id')::uuid
  ));

ALTER TABLE debt_service ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON debt_service
  USING (EXISTS (
    SELECT 1 FROM financing_arrangements fa WHERE fa.id = debt_service.financing_id
      AND fa.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM financing_arrangements fa WHERE fa.id = debt_service.financing_id
      AND fa.company_id = current_setting('app.company_id')::uuid
  ));
