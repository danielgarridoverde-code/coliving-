export interface FinancialMetricSnapshot {
  id: string;
  company_id: string;
  scope_type: 'PROPERTY' | 'ROOM' | string;
  scope_id: string;
  period: string;
  gross_income: string | number;
  operating_expenses: string | number;
  debt_service: string | number;
  noi: string | number;
  ebitda: string | number;
  cash_flow: string | number;
  cumulative_cash_flow: string | number;
  cash_on_cash_return: string | number;
  roi: string | number;
  cap_rate: string | number;
  payback_progress: string | number;
  market_value: string | number;
  equity_value: string | number;
  depreciation_period: string | number;
  depreciation_accumulated: string | number;
  unrealized_gain_loss: string | number;
  computed_at: string;
}

export interface PortfolioSnapshot {
  id: string;
  company_id: string;
  period: string;
  total_properties: number;
  total_invested_capital: string | number;
  total_market_value: string | number;
  total_debt: string | number;
  total_equity: string | number;
  portfolio_noi: string | number;
  portfolio_cash_flow: string | number;
  portfolio_roi: string | number;
  computed_at: string;
}

export interface Insight {
  id: string;
  company_id: string;
  correlation_rule_id?: string | null;
  scope_type: string;
  scope_id: string;
  category: string;
  finding: string;
  cause?: string | null;
  forecast?: string | null;
  recommendation?: string | null;
  confidence: string | number;
  severity: string;
  status: 'OPEN' | 'ACKNOWLEDGED' | 'ACTED' | 'DISMISSED';
  related_entity_refs?: unknown;
  generated_at: string;
}

export interface Recommendation {
  id: string;
  company_id: string;
  insight_id?: string | null;
  action_type: string;
  description: string;
  expected_impact?: Record<string, unknown> | string | null;
  status: string;
  linked_task_id?: string | null;
  created_at: string;
}

export interface Forecast {
  id: string;
  company_id: string;
  scope_type: string;
  scope_id: string;
  metric: string;
  period: string;
  projected_value: string | number;
  projection_method: string;
  generated_at: string;
}

export interface PropertyAcquisition {
  id: string;
  company_id: string;
  property_id: string;
  acquisition_date: string;
  acquisition_price: string | number;
  closing_costs: string | number;
  initial_renovation_cost: string | number;
  total_initial_investment: string | number;
  created_at: string;
  property_name?: string;
}

export interface CapexEntry {
  id: string;
  company_id: string;
  property_id: string;
  room_id?: string | null;
  description: string;
  amount: string | number;
  entry_date: string;
  category: string;
  depreciation_life_months?: number | null;
  financed_by?: string | null;
  created_at: string;
  property_name?: string;
  room_name?: string | null;
}

export interface Financing {
  id: string;
  company_id: string;
  property_id: string;
  type: string;
  principal_amount: string | number;
  interest_rate: string | number;
  term_months: number;
  start_date: string;
  monthly_payment: string | number;
  status: string;
  created_at: string;
  property_name?: string;
}

export interface DebtServiceEntry {
  id: string;
  financing_id: string;
  due_date: string;
  principal_portion: string | number;
  interest_portion: string | number;
  total_payment: string | number;
  balance_after: string | number;
  status: string;
}

export interface PropertyValuation {
  id: string;
  company_id: string;
  property_id: string;
  valuation_date: string;
  value: string | number;
  source: string;
  notes?: string | null;
  created_at: string;
}

export interface SaleScenario {
  id: string;
  company_id: string;
  property_id: string;
  scenario_date: string;
  hypothetical_sale_price: string | number;
  selling_costs: string | number;
  mortgage_payoff: string | number;
  capital_gains_tax_estimate: string | number;
  net_proceeds: string | number;
  realized_gain_loss: string | number;
  created_at: string;
}

export interface UnderwritingAssumptions {
  company_id: string;
  max_ltv: string | number;
  min_dscr: string | number;
  interest_rate: string | number;
  loan_term_months: number;
  cash_flow_reserve_months: string | number;
  updated_at: string;
}

export interface PropertyRefinanceCapacity {
  property_id: string;
  property_name: string;
  market_value: number;
  annual_noi: number;
  existing_debt: number;
  implied_cap_rate: number;
  max_loan_amount: number;
  binding_constraint: 'LTV' | 'DSCR';
  refinance_proceeds: number;
}

export interface CapacityReport {
  assumptions: {
    max_ltv: number;
    min_dscr: number;
    interest_rate: number;
    loan_term_months: number;
    cash_flow_reserve_months: number;
  };
  portfolio: {
    as_of_period: string | null;
    total_properties: number;
    total_market_value: number;
    total_existing_debt: number;
    total_annual_noi: number;
    avg_cap_rate: number;
    current_monthly_cash_flow: number;
  };
  refinance: {
    max_total_refinance_amount: number;
    available_equity_extraction: number;
    added_annual_debt_service: number;
    per_property: PropertyRefinanceCapacity[];
  };
  acquisition: {
    liquidity_contribution: number;
    acquisition_budget: number;
    effective_ltv: number;
    ltv_cap_by_dscr: number;
    avg_property_value: number;
    down_payment_per_property: number;
    max_purchase_price: number | null;
    estimated_acquirable_properties: number;
  };
  portfolio_impact: {
    current_monthly_cash_flow: number;
    projected_monthly_cash_flow: number;
    net_annual_cash_flow_change: number;
    acquisition_debt_service_annual: number;
    acquisition_noi_annual: number;
    refinance_debt_service_annual: number;
  };
}

export interface UpdateUnderwritingAssumptionsInput {
  max_ltv?: number;
  min_dscr?: number;
  interest_rate?: number;
  loan_term_months?: number;
  cash_flow_reserve_months?: number;
}

// ── Financial Overview (live P&L) ────────────────────────────────────────────

export interface MonthlyPropertyRow {
  month: string;           // '2026-01-01'
  property_id: string;
  property_name: string;
  gross_income: number;
  operating_expenses: number;
  noi: number;
  pending_income: number;
  vacancy_loss: number;
}

export interface MonthlyRoomRow {
  month: string;
  room_id: string;
  room_name: string;
  expected_rent: number;
  income_collected: number;
  vacancy_loss: number;
}
