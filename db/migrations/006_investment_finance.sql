CREATE TABLE property_acquisitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  property_id UUID NOT NULL UNIQUE REFERENCES properties(id),
  acquisition_date DATE NOT NULL,
  acquisition_price NUMERIC(14,2) NOT NULL,
  closing_costs NUMERIC(14,2) NOT NULL DEFAULT 0,
  initial_renovation_cost NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_initial_investment NUMERIC(14,2) GENERATED ALWAYS AS
    (acquisition_price + closing_costs + initial_renovation_cost) STORED,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE capex_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  property_id UUID NOT NULL REFERENCES properties(id),
  room_id UUID REFERENCES rooms(id),
  description TEXT NOT NULL, amount NUMERIC(12,2) NOT NULL,
  entry_date DATE NOT NULL, category capex_category NOT NULL,
  depreciation_life_months INT NOT NULL DEFAULT 60,
  financed_by TEXT DEFAULT 'CASH',
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_capex_property ON capex_entries(property_id, entry_date);

CREATE TABLE financing_arrangements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  property_id UUID NOT NULL REFERENCES properties(id),
  type financing_type NOT NULL,
  principal_amount NUMERIC(14,2) NOT NULL,
  interest_rate NUMERIC(6,4) NOT NULL,
  term_months INT NOT NULL, start_date DATE NOT NULL,
  monthly_payment NUMERIC(12,2) NOT NULL,
  status financing_status NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_financing_property ON financing_arrangements(property_id, status);

CREATE TABLE debt_service (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  financing_id UUID NOT NULL REFERENCES financing_arrangements(id),
  due_date DATE NOT NULL,
  principal_portion NUMERIC(12,2) NOT NULL,
  interest_portion NUMERIC(12,2) NOT NULL,
  total_payment NUMERIC(12,2) NOT NULL,
  balance_after NUMERIC(14,2) NOT NULL,
  status TEXT DEFAULT 'SCHEDULED'
);
CREATE INDEX idx_debt_service_due ON debt_service(financing_id, due_date);

CREATE TABLE depreciation_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type TEXT NOT NULL CHECK (source_type IN ('ACQUISITION','CAPEX')),
  source_id UUID NOT NULL,
  period DATE NOT NULL,
  depreciation_amount NUMERIC(12,2) NOT NULL,
  accumulated_depreciation NUMERIC(14,2) NOT NULL,
  book_value NUMERIC(14,2) NOT NULL
);
CREATE INDEX idx_depreciation_source ON depreciation_schedules(source_type, source_id, period);

CREATE TABLE property_valuations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  property_id UUID NOT NULL REFERENCES properties(id),
  valuation_date DATE NOT NULL,
  value NUMERIC(14,2) NOT NULL,
  source valuation_source NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_valuations_property ON property_valuations(property_id, valuation_date DESC);

CREATE TABLE financial_metric_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  scope_type metric_scope NOT NULL,
  scope_id UUID NOT NULL,
  period DATE NOT NULL,
  gross_income NUMERIC(14,2) DEFAULT 0, operating_expenses NUMERIC(14,2) DEFAULT 0,
  debt_service NUMERIC(14,2) DEFAULT 0,
  noi NUMERIC(14,2) DEFAULT 0, ebitda NUMERIC(14,2) DEFAULT 0,
  cash_flow NUMERIC(14,2) DEFAULT 0, cumulative_cash_flow NUMERIC(14,2) DEFAULT 0,
  cash_on_cash_return NUMERIC(8,4), roi NUMERIC(8,4), cap_rate NUMERIC(8,4),
  payback_progress NUMERIC(8,4),
  market_value NUMERIC(14,2), equity_value NUMERIC(14,2),
  depreciation_period NUMERIC(12,2) DEFAULT 0, depreciation_accumulated NUMERIC(14,2) DEFAULT 0,
  unrealized_gain_loss NUMERIC(14,2),
  computed_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(scope_type, scope_id, period)
);
CREATE INDEX idx_fms_scope_period ON financial_metric_snapshots(scope_type, scope_id, period DESC);
CREATE INDEX idx_fms_company_period ON financial_metric_snapshots(company_id, period);

CREATE TABLE portfolio_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  period DATE NOT NULL,
  total_properties INT, total_invested_capital NUMERIC(16,2), total_market_value NUMERIC(16,2),
  total_debt NUMERIC(16,2), total_equity NUMERIC(16,2),
  portfolio_noi NUMERIC(14,2), portfolio_cash_flow NUMERIC(14,2), portfolio_roi NUMERIC(8,4),
  computed_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(company_id, period)
);

CREATE TABLE sale_scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  property_id UUID NOT NULL REFERENCES properties(id),
  scenario_date DATE NOT NULL DEFAULT CURRENT_DATE,
  hypothetical_sale_price NUMERIC(14,2) NOT NULL,
  selling_costs NUMERIC(12,2) DEFAULT 0, mortgage_payoff NUMERIC(14,2) DEFAULT 0,
  capital_gains_tax_estimate NUMERIC(12,2) DEFAULT 0,
  net_proceeds NUMERIC(14,2), realized_gain_loss NUMERIC(14,2),
  created_at TIMESTAMPTZ DEFAULT now()
);
