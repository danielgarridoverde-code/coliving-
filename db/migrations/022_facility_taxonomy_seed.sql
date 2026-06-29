-- Priority 2 (Facility Model) — minimal default facility_taxonomy seed.
--
-- Backfills every existing company with a flat, top-level taxonomy (D13:
-- parent_taxonomy_id is nullable and unused here — hierarchy can be layered
-- on later with zero retrofit cost, per the create+deprecate convention).
-- Idempotent: skips any company that already has facility_taxonomy rows, so
-- re-running this INSERT is always safe.
--
-- Future companies: no company-creation service method exists in src/ to
-- hook this into — companies are provisioned out-of-band, not via an app
-- flow (grep for `INSERT INTO companies` across src/ returns nothing). When
-- such a flow is built, it should call this same seed set; until then,
-- re-apply this INSERT for any company created after this migration runs.
-- No-op today if `companies` is empty (expected pre-launch).

INSERT INTO facility_taxonomy (company_id, name)
SELECT c.id, t.name
FROM companies c
CROSS JOIN (VALUES
  ('HVAC'),
  ('Plumbing'),
  ('Electrical'),
  ('Laundry'),
  ('Security & Access Control'),
  ('Common Area Furnishings'),
  ('Elevator'),
  ('Fire & Safety Systems')
) AS t(name)
WHERE NOT EXISTS (
  SELECT 1 FROM facility_taxonomy ft WHERE ft.company_id = c.id
);
