-- 026 Property Evaluations: acquisition evaluator with renovation catalog and ROI analysis

-- ─── Renovation catalog (per-company, auto-seeded with defaults on first use) ───
CREATE TABLE renovation_catalog (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID NOT NULL REFERENCES companies(id),
  category      TEXT NOT NULL,
  item_code     TEXT NOT NULL,
  description   TEXT NOT NULL,
  unit          TEXT NOT NULL,   -- 'unidad', 'm²', 'm lineal', 'global'
  unit_price    NUMERIC(14,2) NOT NULL,
  notes         TEXT,
  active        BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order    INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, item_code)
);

CREATE INDEX idx_renovation_catalog_company ON renovation_catalog(company_id, category, active);
ALTER TABLE renovation_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON renovation_catalog
  USING (company_id = current_setting('app.company_id', TRUE)::uuid);

-- ─── Property evaluations ────────────────────────────────────────────────────
CREATE TABLE property_evaluations (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id       UUID NOT NULL REFERENCES companies(id),
  name             TEXT NOT NULL,
  address          TEXT,
  city             TEXT,
  asking_price     NUMERIC(14,2),
  negotiated_price NUMERIC(14,2),
  closing_costs_pct NUMERIC(5,2) NOT NULL DEFAULT 3.5,  -- % of purchase price
  num_rooms        INT NOT NULL DEFAULT 1,
  sqm_total        NUMERIC(8,2),
  expected_monthly_rent_per_room NUMERIC(14,2),
  expected_occupancy_pct NUMERIC(5,2) NOT NULL DEFAULT 90,
  monthly_opex_estimate NUMERIC(14,2) DEFAULT 0,
  notes            TEXT,
  status           TEXT NOT NULL DEFAULT 'DRAFT'
                     CHECK (status IN ('DRAFT','VIABLE','NOT_VIABLE','ACQUIRED','DISCARDED')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at       TIMESTAMPTZ
);

CREATE INDEX idx_property_evaluations_company ON property_evaluations(company_id, status)
  WHERE deleted_at IS NULL;
ALTER TABLE property_evaluations ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON property_evaluations
  USING (company_id = current_setting('app.company_id', TRUE)::uuid);

-- ─── Evaluation line items ────────────────────────────────────────────────────
CREATE TABLE evaluation_line_items (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evaluation_id     UUID NOT NULL REFERENCES property_evaluations(id) ON DELETE CASCADE,
  catalog_item_id   UUID REFERENCES renovation_catalog(id) ON DELETE SET NULL,
  category          TEXT NOT NULL,
  description       TEXT NOT NULL,
  unit              TEXT NOT NULL,
  unit_price        NUMERIC(14,2) NOT NULL,
  quantity          NUMERIC(10,2) NOT NULL DEFAULT 1,
  subtotal          NUMERIC(14,2) GENERATED ALWAYS AS (unit_price * quantity) STORED,
  notes             TEXT,
  sort_order        INT NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_eval_line_items_eval ON evaluation_line_items(evaluation_id);
ALTER TABLE evaluation_line_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON evaluation_line_items
  USING (
    evaluation_id IN (
      SELECT id FROM property_evaluations
      WHERE company_id = current_setting('app.company_id', TRUE)::uuid
    )
  );

-- Grants
GRANT ALL ON renovation_catalog TO coliving;
GRANT ALL ON property_evaluations TO coliving;
GRANT ALL ON evaluation_line_items TO coliving;
GRANT ALL ON renovation_catalog TO system_worker;
GRANT ALL ON property_evaluations TO system_worker;
GRANT ALL ON evaluation_line_items TO system_worker;
