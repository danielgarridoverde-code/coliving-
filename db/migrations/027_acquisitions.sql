-- 027 Acquisitions: full pre-purchase property analysis module
-- Tables: acquisitions, acquisition_financing, acquisition_utilities, acquisition_opex,
--         mobile_home_park_data, acq_inspection_zones, acq_inspection_items,
--         contractors, quote_requests, quote_request_items, acquisition_learning

-- ─── Main acquisitions table ─────────────────────────────────────────────────
CREATE TABLE acquisitions (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id               UUID NOT NULL REFERENCES companies(id),
  name                     TEXT NOT NULL,
  acquisition_type         TEXT NOT NULL DEFAULT 'CASA'
                             CHECK (acquisition_type IN ('CASA','MOBILE_HOME','MULTIFAMILY','OTRO')),
  status                   TEXT NOT NULL DEFAULT 'DRAFT'
                             CHECK (status IN ('DRAFT','ANALYZING','OFFER_MADE','UNDER_CONTRACT','ACQUIRED','REJECTED','DISCARDED')),
  decision                 TEXT CHECK (decision IN ('COMPRAR','NEGOCIAR','RECHAZAR')),
  decision_reason          TEXT,
  blocks_purchase_count    INT NOT NULL DEFAULT 0,

  -- Location
  address                  TEXT,
  city                     TEXT,
  state_region             TEXT,
  zip                      TEXT,

  -- Physical attributes
  year_built               INT,
  lot_size_sqft            NUMERIC(12,2),
  built_area_sqft          NUMERIC(12,2),
  current_bedrooms         INT,
  current_bathrooms        NUMERIC(4,1),
  has_garage               BOOLEAN NOT NULL DEFAULT FALSE,
  has_basement             BOOLEAN NOT NULL DEFAULT FALSE,

  -- HOA
  has_hoa                  BOOLEAN NOT NULL DEFAULT FALSE,
  hoa_monthly              NUMERIC(10,2),

  -- Taxes & Insurance (annual)
  annual_taxes             NUMERIC(10,2),
  annual_insurance_estimate NUMERIC(10,2),

  -- Pricing
  asking_price             NUMERIC(14,2),
  negotiated_price         NUMERIC(14,2),
  arv                      NUMERIC(14,2),   -- After Repair Value
  closing_costs_pct        NUMERIC(5,2) NOT NULL DEFAULT 3.5,
  inspection_cost          NUMERIC(10,2),
  appraisal_cost           NUMERIC(10,2),
  permit_costs             NUMERIC(10,2),
  legal_costs              NUMERIC(10,2),

  -- Coliving potential
  potential_bedrooms       INT,
  potential_bathrooms      NUMERIC(4,1),
  convertible_spaces       JSONB,           -- [{space: "sala", converts_to: "cuarto"}]
  expected_monthly_rent_per_room NUMERIC(10,2),
  expected_occupancy_pct   NUMERIC(5,2) NOT NULL DEFAULT 90,

  -- Negotiation engine output (computed and stored)
  target_price             NUMERIC(14,2),
  max_recommended_price    NUMERIC(14,2),
  overprice_estimate       NUMERIC(14,2),

  -- Learning (projected at decision time)
  projected_roi            NUMERIC(8,4),
  projected_cap_rate       NUMERIC(8,4),
  projected_renovation_cost NUMERIC(14,2),

  notes                    TEXT,
  decided_at               TIMESTAMPTZ,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at               TIMESTAMPTZ
);

CREATE INDEX idx_acquisitions_company ON acquisitions(company_id, status) WHERE deleted_at IS NULL;
ALTER TABLE acquisitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON acquisitions
  USING (company_id = current_setting('app.company_id', TRUE)::uuid);

-- ─── Financing details ────────────────────────────────────────────────────────
CREATE TABLE acquisition_financing (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  acquisition_id        UUID NOT NULL REFERENCES acquisitions(id) ON DELETE CASCADE,
  loan_type             TEXT NOT NULL DEFAULT 'CONVENTIONAL'
                          CHECK (loan_type IN ('FHA','CONVENTIONAL','USDA','INVESTOR','CASH','SELLER_FINANCING')),
  down_payment_pct      NUMERIC(5,2) NOT NULL DEFAULT 20,
  interest_rate         NUMERIC(6,4),           -- annual %
  term_months           INT,                     -- e.g. 360 = 30 years
  monthly_pmi           NUMERIC(10,2),           -- PMI/MIP for FHA or Conv <20%
  origination_fee_pct   NUMERIC(5,2) DEFAULT 0, -- loan origination fee %
  seller_concessions    NUMERIC(10,2) DEFAULT 0, -- seller pays closing costs portion
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(acquisition_id)
);

CREATE INDEX idx_acq_financing_acq ON acquisition_financing(acquisition_id);
ALTER TABLE acquisition_financing ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON acquisition_financing
  USING (acquisition_id IN (
    SELECT id FROM acquisitions WHERE company_id = current_setting('app.company_id', TRUE)::uuid
  ));

-- ─── Utility cost projections ─────────────────────────────────────────────────
CREATE TABLE acquisition_utilities (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  acquisition_id  UUID NOT NULL REFERENCES acquisitions(id) ON DELETE CASCADE,
  water_monthly   NUMERIC(10,2) DEFAULT 0,
  electricity_monthly NUMERIC(10,2) DEFAULT 0,
  gas_monthly     NUMERIC(10,2) DEFAULT 0,
  internet_monthly NUMERIC(10,2) DEFAULT 0,
  trash_monthly   NUMERIC(10,2) DEFAULT 0,
  sewage_monthly  NUMERIC(10,2) DEFAULT 0,
  notes           TEXT,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(acquisition_id)
);

ALTER TABLE acquisition_utilities ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON acquisition_utilities
  USING (acquisition_id IN (
    SELECT id FROM acquisitions WHERE company_id = current_setting('app.company_id', TRUE)::uuid
  ));

-- ─── Operating expense projections ───────────────────────────────────────────
CREATE TABLE acquisition_opex (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  acquisition_id        UUID NOT NULL REFERENCES acquisitions(id) ON DELETE CASCADE,
  landscaping_monthly   NUMERIC(10,2) DEFAULT 0,
  pest_control_monthly  NUMERIC(10,2) DEFAULT 0,
  cleaning_monthly      NUMERIC(10,2) DEFAULT 0,
  maintenance_monthly   NUMERIC(10,2) DEFAULT 0,
  capex_reserve_pct     NUMERIC(5,2) DEFAULT 5,     -- % of gross income
  vacancy_rate_pct      NUMERIC(5,2) DEFAULT 10,    -- assumed vacancy
  appreciation_annual_pct NUMERIC(5,2) DEFAULT 3,   -- for 5yr ROI projection
  holding_years         INT DEFAULT 5,               -- investment horizon
  notes                 TEXT,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(acquisition_id)
);

ALTER TABLE acquisition_opex ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON acquisition_opex
  USING (acquisition_id IN (
    SELECT id FROM acquisitions WHERE company_id = current_setting('app.company_id', TRUE)::uuid
  ));

-- ─── Mobile home park data (only for MOBILE_HOME type) ───────────────────────
CREATE TABLE mobile_home_park_data (
  id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  acquisition_id              UUID NOT NULL REFERENCES acquisitions(id) ON DELETE CASCADE,
  park_name                   TEXT,
  park_address                TEXT,
  lot_rent_monthly            NUMERIC(10,2),
  deposit_required            NUMERIC(10,2),
  annual_lot_rent_increase_pct NUMERIC(5,2),
  age_restriction_min         INT DEFAULT 0,   -- 0 = no restriction, 55 = 55+
  approval_requirements       TEXT,
  park_restrictions           TEXT,
  -- One-time costs
  transport_cost              NUMERIC(10,2),
  installation_cost           NUMERIC(10,2),
  connection_costs            NUMERIC(10,2),   -- water/electric/sewer hookup
  notes                       TEXT,
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(acquisition_id)
);

ALTER TABLE mobile_home_park_data ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON mobile_home_park_data
  USING (acquisition_id IN (
    SELECT id FROM acquisitions WHERE company_id = current_setting('app.company_id', TRUE)::uuid
  ));

-- ─── Inspection zones ────────────────────────────────────────────────────────
CREATE TABLE acq_inspection_zones (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  acquisition_id  UUID NOT NULL REFERENCES acquisitions(id) ON DELETE CASCADE,
  zone_type       TEXT NOT NULL
                    CHECK (zone_type IN ('EXTERIOR','ESTRUCTURA','INTERIOR','COCINA','BANO',
                                        'ELECTRICIDAD','PLOMERIA','HVAC','GAS','SEGURIDAD',
                                        'CONVERSION_COLIVING','OTRO')),
  zone_label      TEXT,    -- custom name if zone_type = 'OTRO'
  sort_order      INT NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_acq_zones_acq ON acq_inspection_zones(acquisition_id, sort_order);
ALTER TABLE acq_inspection_zones ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON acq_inspection_zones
  USING (acquisition_id IN (
    SELECT id FROM acquisitions WHERE company_id = current_setting('app.company_id', TRUE)::uuid
  ));

-- ─── Inspection items (findings per zone) ────────────────────────────────────
CREATE TABLE acq_inspection_items (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id          UUID NOT NULL REFERENCES acq_inspection_zones(id) ON DELETE CASCADE,
  element          TEXT NOT NULL,   -- what was inspected
  condition        TEXT NOT NULL DEFAULT 'BUENO'
                     CHECK (condition IN ('EXCELENTE','BUENO','REGULAR','MALO','CRITICO')),
  severity         TEXT CHECK (severity IN ('MENOR','MAYOR')),
  blocks_purchase  BOOLEAN NOT NULL DEFAULT FALSE,
  description      TEXT,
  photo_urls       TEXT[] NOT NULL DEFAULT '{}',
  estimated_cost   NUMERIC(10,2),
  catalog_item_id  UUID REFERENCES renovation_catalog(id) ON DELETE SET NULL,
  notes            TEXT,
  sort_order       INT NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_acq_items_zone ON acq_inspection_items(zone_id, sort_order);
ALTER TABLE acq_inspection_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON acq_inspection_items
  USING (zone_id IN (
    SELECT z.id FROM acq_inspection_zones z
    JOIN acquisitions a ON z.acquisition_id = a.id
    WHERE a.company_id = current_setting('app.company_id', TRUE)::uuid
  ));

-- ─── Contractors ─────────────────────────────────────────────────────────────
CREATE TABLE contractors (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id   UUID NOT NULL REFERENCES companies(id),
  name         TEXT NOT NULL,
  specialty    TEXT,    -- e.g. 'Plomería', 'Electricidad', 'General'
  email        TEXT,
  phone        TEXT,
  website      TEXT,
  notes        TEXT,
  active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_contractors_company ON contractors(company_id, active);
ALTER TABLE contractors ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON contractors
  USING (company_id = current_setting('app.company_id', TRUE)::uuid);

-- ─── Quote requests (sent to contractors for MAYOR items) ────────────────────
CREATE TABLE quote_requests (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  acquisition_id   UUID NOT NULL REFERENCES acquisitions(id) ON DELETE CASCADE,
  contractor_id    UUID NOT NULL REFERENCES contractors(id),
  status           TEXT NOT NULL DEFAULT 'DRAFT'
                     CHECK (status IN ('DRAFT','SENT','QUOTED','ACCEPTED','REJECTED')),
  message          TEXT,
  photo_urls       TEXT[] NOT NULL DEFAULT '{}',
  inspection_item_ids UUID[] NOT NULL DEFAULT '{}',   -- items this quote covers
  total_quoted     NUMERIC(14,2),                      -- filled when contractor quotes
  notes            TEXT,
  sent_at          TIMESTAMPTZ,
  quoted_at        TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_quote_requests_acq ON quote_requests(acquisition_id, status);
CREATE INDEX idx_quote_requests_contractor ON quote_requests(contractor_id);
ALTER TABLE quote_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON quote_requests
  USING (acquisition_id IN (
    SELECT id FROM acquisitions WHERE company_id = current_setting('app.company_id', TRUE)::uuid
  ));

-- ─── Quote request line items ─────────────────────────────────────────────────
CREATE TABLE quote_request_items (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id   UUID NOT NULL REFERENCES quote_requests(id) ON DELETE CASCADE,
  description  TEXT NOT NULL,
  quantity     NUMERIC(10,2) NOT NULL DEFAULT 1,
  unit         TEXT NOT NULL DEFAULT 'global',
  unit_price   NUMERIC(14,2) NOT NULL,
  subtotal     NUMERIC(14,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  notes        TEXT,
  sort_order   INT NOT NULL DEFAULT 0
);

CREATE INDEX idx_quote_items_request ON quote_request_items(request_id);
ALTER TABLE quote_request_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON quote_request_items
  USING (request_id IN (
    SELECT qr.id FROM quote_requests qr
    JOIN acquisitions a ON qr.acquisition_id = a.id
    WHERE a.company_id = current_setting('app.company_id', TRUE)::uuid
  ));

-- ─── Acquisition learning (projected vs actual) ───────────────────────────────
CREATE TABLE acquisition_learning (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  acquisition_id            UUID NOT NULL REFERENCES acquisitions(id) ON DELETE CASCADE,
  -- Projected at decision time
  projected_roi             NUMERIC(8,4),
  projected_cap_rate        NUMERIC(8,4),
  projected_renovation_cost NUMERIC(14,2),
  projected_monthly_cashflow NUMERIC(12,2),
  projected_dscr            NUMERIC(6,4),
  -- Actual (filled after property is operating)
  actual_roi                NUMERIC(8,4),
  actual_cap_rate           NUMERIC(8,4),
  actual_renovation_cost    NUMERIC(14,2),
  actual_monthly_cashflow   NUMERIC(12,2),
  actual_dscr               NUMERIC(6,4),
  -- Variances (GENERATED)
  roi_variance              NUMERIC(8,4) GENERATED ALWAYS AS (actual_roi - projected_roi) STORED,
  cap_rate_variance         NUMERIC(8,4) GENERATED ALWAYS AS (actual_cap_rate - projected_cap_rate) STORED,
  renovation_variance       NUMERIC(14,2) GENERATED ALWAYS AS (actual_renovation_cost - projected_renovation_cost) STORED,
  -- Inspector tracking (who did the inspection — learning about inspector accuracy)
  inspector_name            TEXT,
  inspection_date           DATE,
  notes                     TEXT,
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(acquisition_id)
);

ALTER TABLE acquisition_learning ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON acquisition_learning
  USING (acquisition_id IN (
    SELECT id FROM acquisitions WHERE company_id = current_setting('app.company_id', TRUE)::uuid
  ));

-- ─── Grants ───────────────────────────────────────────────────────────────────
GRANT ALL ON acquisitions TO coliving;
GRANT ALL ON acquisition_financing TO coliving;
GRANT ALL ON acquisition_utilities TO coliving;
GRANT ALL ON acquisition_opex TO coliving;
GRANT ALL ON mobile_home_park_data TO coliving;
GRANT ALL ON acq_inspection_zones TO coliving;
GRANT ALL ON acq_inspection_items TO coliving;
GRANT ALL ON contractors TO coliving;
GRANT ALL ON quote_requests TO coliving;
GRANT ALL ON quote_request_items TO coliving;
GRANT ALL ON acquisition_learning TO coliving;

GRANT ALL ON acquisitions TO system_worker;
GRANT ALL ON acquisition_financing TO system_worker;
GRANT ALL ON acquisition_utilities TO system_worker;
GRANT ALL ON acquisition_opex TO system_worker;
GRANT ALL ON mobile_home_park_data TO system_worker;
GRANT ALL ON acq_inspection_zones TO system_worker;
GRANT ALL ON acq_inspection_items TO system_worker;
GRANT ALL ON contractors TO system_worker;
GRANT ALL ON quote_requests TO system_worker;
GRANT ALL ON quote_request_items TO system_worker;
GRANT ALL ON acquisition_learning TO system_worker;
