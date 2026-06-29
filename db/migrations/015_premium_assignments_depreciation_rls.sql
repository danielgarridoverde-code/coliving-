-- RLS coverage for premium_assignments and depreciation_schedules — both
-- ACTIVE financial-adjacent tables previously had RLS fully disabled
-- (Finding 3, reclassified ACTIVE not dormant). Both are written/read only
-- via system_worker (BYPASSRLS) today, so enabling RLS here is a
-- zero-regression, additive change that closes the gap before any future
-- tenant-scoped query path is added.

-- premium_assignments: single-hop FK-join through resident_id -> residents,
-- same pattern as 012/013/016/018 (referrals/warnings/equity_scores/
-- resident_visits/resident_emergency_contacts/resident_vehicles).
ALTER TABLE premium_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON premium_assignments
  USING (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = premium_assignments.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = premium_assignments.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ));

-- depreciation_schedules: no FK column (polymorphic source_type/source_id).
-- Two-branch join mirrors the existing application-level query logic in
-- analytics/listeners/period-closed.listener.ts.
ALTER TABLE depreciation_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON depreciation_schedules
  USING (
    (source_type = 'ACQUISITION' AND EXISTS (
      SELECT 1 FROM property_acquisitions pa WHERE pa.id = depreciation_schedules.source_id
        AND pa.company_id = current_setting('app.company_id')::uuid))
    OR
    (source_type = 'CAPEX' AND EXISTS (
      SELECT 1 FROM capex_entries ce WHERE ce.id = depreciation_schedules.source_id
        AND ce.company_id = current_setting('app.company_id')::uuid))
  )
  WITH CHECK (
    (source_type = 'ACQUISITION' AND EXISTS (
      SELECT 1 FROM property_acquisitions pa WHERE pa.id = depreciation_schedules.source_id
        AND pa.company_id = current_setting('app.company_id')::uuid))
    OR
    (source_type = 'CAPEX' AND EXISTS (
      SELECT 1 FROM capex_entries ce WHERE ce.id = depreciation_schedules.source_id
        AND ce.company_id = current_setting('app.company_id')::uuid))
  );
