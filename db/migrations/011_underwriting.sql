-- Configurable underwriting assumptions used by the acquisition/refinance
-- capacity engine. One row per company; seeded with conservative defaults
-- on first read if missing (see UnderwritingService.getAssumptions).
CREATE TABLE IF NOT EXISTS underwriting_assumptions (
  company_id UUID PRIMARY KEY REFERENCES companies(id) ON DELETE CASCADE,
  max_ltv NUMERIC(6,4) NOT NULL DEFAULT 0.75,
  min_dscr NUMERIC(6,4) NOT NULL DEFAULT 1.20,
  interest_rate NUMERIC(6,4) NOT NULL DEFAULT 0.065,
  loan_term_months INT NOT NULL DEFAULT 360,
  cash_flow_reserve_months NUMERIC(6,2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE underwriting_assumptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON underwriting_assumptions
  USING (company_id = current_setting('app.company_id')::uuid)
  WITH CHECK (company_id = current_setting('app.company_id')::uuid);
