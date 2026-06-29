-- D7-D16 — PLACES / FACILITY MODEL (Migration 020)
--
-- places: foundational spatial/location abstraction (D14) covering Facility,
-- Common Area, Outdoor Area, Infrastructure Zone. rooms (live, migration 002)
-- is explicitly NOT unified — it stays independent and is bridged via
-- v_places, a 2-way UNION (places ∪ rooms) per D12'/D14.
--
-- facility_taxonomy: data-driven, hierarchical facility category lookup
-- (D7/D13) — nullable self-referencing parent_taxonomy_id from day one;
-- corrections follow a create+deprecate convention (deprecated_at), never
-- edit-in-place.
--
-- facility_profile: Facility-subtype extension of places (D14), keyed 1:1 on
-- place_id. taxonomy_id -> facility_taxonomy (D7). recurrence_interval_days/
-- last_serviced_at are D8's recurrence fields (minimal, additive — a future
-- standalone recurrence engine can layer on top). No monetary columns (D9).
--
-- shared_resources (migration 002) is untouched: D16 concluded it is a peer
-- entity, not a Place — connected to places only via a future nullable
-- shared_resources.place_id (Asset pattern), deferred, not part of this
-- migration.

CREATE TYPE place_type AS ENUM ('FACILITY','COMMON_AREA','OUTDOOR_AREA','INFRASTRUCTURE_ZONE');

CREATE TABLE places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  property_id UUID NOT NULL REFERENCES properties(id),
  place_type place_type NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  description TEXT,
  sqm NUMERIC,
  created_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE(property_id, name)
);
CREATE INDEX idx_places_property ON places(property_id);
CREATE INDEX idx_places_company_type ON places(company_id, place_type);

ALTER TABLE places ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON places
  USING (company_id = current_setting('app.company_id')::uuid)
  WITH CHECK (company_id = current_setting('app.company_id')::uuid);


-- D7/D13 — facility taxonomy (data-driven, hierarchical)

CREATE TABLE facility_taxonomy (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  parent_taxonomy_id UUID REFERENCES facility_taxonomy(id),
  name TEXT NOT NULL,
  deprecated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_facility_taxonomy_company ON facility_taxonomy(company_id);
CREATE INDEX idx_facility_taxonomy_parent ON facility_taxonomy(parent_taxonomy_id);

ALTER TABLE facility_taxonomy ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON facility_taxonomy
  USING (company_id = current_setting('app.company_id')::uuid)
  WITH CHECK (company_id = current_setting('app.company_id')::uuid);


-- D8/D9 — facility profile (Facility = Place subtype, D14)
-- place_id is both PK and FK: a 1:1 extension of places where
-- place_type = 'FACILITY' (app-layer invariant, not DB-enforced —
-- consistent with this schema's existing convention of enforcing soft
-- business invariants at the service layer).

CREATE TABLE facility_profile (
  place_id UUID PRIMARY KEY REFERENCES places(id),
  taxonomy_id UUID REFERENCES facility_taxonomy(id),
  recurrence_interval_days INT,
  last_serviced_at TIMESTAMPTZ
);
CREATE INDEX idx_facility_profile_taxonomy ON facility_profile(taxonomy_id);

ALTER TABLE facility_profile ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON facility_profile
  USING (EXISTS (
    SELECT 1 FROM places p WHERE p.id = facility_profile.place_id
      AND p.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM places p WHERE p.id = facility_profile.place_id
      AND p.company_id = current_setting('app.company_id')::uuid
  ));


-- D12'/D14 — v_places: unified location view (places ∪ rooms).
-- security_invoker required (PG15+) so the view is subject to the querying
-- role's RLS, not the view owner's — without it, a view over RLS-protected
-- tables can silently bypass tenant isolation for any caller.

CREATE VIEW v_places WITH (security_invoker = true) AS
  SELECT id, company_id, property_id,
         'PLACE'::TEXT AS location_type,
         place_type::TEXT AS place_type,
         name, status, description, sqm
  FROM places
  WHERE deleted_at IS NULL
UNION ALL
  SELECT id, company_id, property_id,
         'ROOM'::TEXT AS location_type,
         NULL::TEXT AS place_type,
         name, status::TEXT AS status, description, sqm
  FROM rooms
  WHERE deleted_at IS NULL;
