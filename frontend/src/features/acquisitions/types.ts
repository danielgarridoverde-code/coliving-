export type AcquisitionType = 'CASA' | 'MOBILE_HOME' | 'MULTIFAMILY' | 'OTRO';
export type AcquisitionStatus = 'DRAFT' | 'ANALYZING' | 'OFFER_MADE' | 'UNDER_CONTRACT' | 'ACQUIRED' | 'REJECTED' | 'DISCARDED';
export type Decision = 'COMPRAR' | 'NEGOCIAR' | 'RECHAZAR';
export type LoanType = 'FHA' | 'CONVENTIONAL' | 'USDA' | 'INVESTOR' | 'CASH' | 'SELLER_FINANCING';
export type InspectionCondition = 'EXCELENTE' | 'BUENO' | 'REGULAR' | 'MALO' | 'CRITICO';
export type InspectionSeverity = 'MENOR' | 'MAYOR';
export type ZoneType = 'EXTERIOR' | 'ESTRUCTURA' | 'INTERIOR' | 'COCINA' | 'BANO' | 'ELECTRICIDAD' | 'PLOMERIA' | 'HVAC' | 'GAS' | 'SEGURIDAD' | 'CONVERSION_COLIVING' | 'OTRO';
export type QuoteStatus = 'DRAFT' | 'SENT' | 'QUOTED' | 'ACCEPTED' | 'REJECTED';

export interface AcquisitionFinancing {
  id: string;
  acquisition_id: string;
  loan_type: LoanType;
  down_payment_pct: number;
  interest_rate: number | null;
  term_months: number | null;
  monthly_pmi: number | null;
  origination_fee_pct: number;
  seller_concessions: number;
  notes: string | null;
}

export interface AcquisitionUtilities {
  id: string;
  water_monthly: number;
  electricity_monthly: number;
  gas_monthly: number;
  internet_monthly: number;
  trash_monthly: number;
  sewage_monthly: number;
  notes: string | null;
}

export interface AcquisitionOpex {
  id: string;
  landscaping_monthly: number;
  pest_control_monthly: number;
  cleaning_monthly: number;
  maintenance_monthly: number;
  capex_reserve_pct: number;
  vacancy_rate_pct: number;
  appreciation_annual_pct: number;
  holding_years: number;
  notes: string | null;
}

export interface MobileHomeParkData {
  id: string;
  park_name: string | null;
  park_address: string | null;
  lot_rent_monthly: number | null;
  deposit_required: number | null;
  annual_lot_rent_increase_pct: number | null;
  age_restriction_min: number;
  approval_requirements: string | null;
  park_restrictions: string | null;
  transport_cost: number | null;
  installation_cost: number | null;
  connection_costs: number | null;
  notes: string | null;
}

export interface InspectionItem {
  id: string;
  zone_id: string;
  element: string;
  condition: InspectionCondition;
  severity: InspectionSeverity | null;
  blocks_purchase: boolean;
  description: string | null;
  photo_urls: string[];
  estimated_cost: number | null;
  catalog_item_id: string | null;
  notes: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface InspectionZone {
  id: string;
  acquisition_id: string;
  zone_type: ZoneType;
  zone_label: string | null;
  sort_order: number;
  items: InspectionItem[];
}

export interface Contractor {
  id: string;
  company_id: string;
  name: string;
  specialty: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  notes: string | null;
  active: boolean;
  created_at: string;
}

export interface QuoteRequestItem {
  id: string;
  request_id: string;
  description: string;
  quantity: number;
  unit: string;
  unit_price: number;
  subtotal: number;
  notes: string | null;
}

export interface QuoteRequest {
  id: string;
  acquisition_id: string;
  contractor_id: string;
  contractor: Contractor;
  status: QuoteStatus;
  message: string | null;
  photo_urls: string[];
  inspection_item_ids: string[];
  total_quoted: number | null;
  notes: string | null;
  sent_at: string | null;
  quoted_at: string | null;
  items: QuoteRequestItem[];
  created_at: string;
}

export interface AcquisitionLearning {
  id: string;
  projected_roi: number | null;
  projected_cap_rate: number | null;
  projected_renovation_cost: number | null;
  projected_monthly_cashflow: number | null;
  projected_dscr: number | null;
  actual_roi: number | null;
  actual_cap_rate: number | null;
  actual_renovation_cost: number | null;
  actual_monthly_cashflow: number | null;
  actual_dscr: number | null;
  roi_variance: number | null;
  cap_rate_variance: number | null;
  renovation_variance: number | null;
  inspector_name: string | null;
  inspection_date: string | null;
}

export interface Acquisition {
  id: string;
  company_id: string;
  name: string;
  acquisition_type: AcquisitionType;
  status: AcquisitionStatus;
  decision: Decision | null;
  decision_reason: string | null;
  blocks_purchase_count: number;

  // Location
  address: string | null;
  city: string | null;
  state_region: string | null;
  zip: string | null;

  // Physical
  year_built: number | null;
  lot_size_sqft: number | null;
  built_area_sqft: number | null;
  current_bedrooms: number | null;
  current_bathrooms: number | null;
  has_garage: boolean;
  has_basement: boolean;
  has_hoa: boolean;
  hoa_monthly: number | null;
  annual_taxes: number | null;
  annual_insurance_estimate: number | null;

  // Pricing
  asking_price: number | null;
  negotiated_price: number | null;
  arv: number | null;
  closing_costs_pct: number;
  inspection_cost: number | null;
  appraisal_cost: number | null;
  permit_costs: number | null;
  legal_costs: number | null;

  // Coliving potential
  potential_bedrooms: number | null;
  potential_bathrooms: number | null;
  convertible_spaces: Array<{ space: string; converts_to: string }> | null;
  expected_monthly_rent_per_room: number | null;
  expected_occupancy_pct: number;

  // Negotiation
  target_price: number | null;
  max_recommended_price: number | null;
  overprice_estimate: number | null;

  notes: string | null;
  created_at: string;
  updated_at: string;

  // From list query
  loan_type?: LoanType | null;
  down_payment_pct?: number | null;
  estimated_renovation_total?: number;
  blocks_count?: number;

  // From detail query
  financing?: AcquisitionFinancing | null;
  utilities?: AcquisitionUtilities | null;
  opex?: AcquisitionOpex | null;
  mobile_home_park?: MobileHomeParkData | null;
  learning?: AcquisitionLearning | null;
  inspection_zones?: InspectionZone[];
  quote_requests?: QuoteRequest[];
}

// ─── Financial Engine ─────────────────────────────────────────────────────────

export interface FinancialAnalysis {
  // Capital
  down_payment: number;
  closing_costs: number;
  one_time_costs: number;  // inspection + appraisal + permits + legal
  renovation_cost: number;
  mh_setup_costs: number;  // mobile home only
  total_capital_required: number;

  // Loan
  loan_amount: number;
  monthly_payment: number;  // P&I
  monthly_pmi: number;
  total_monthly_debt_service: number;
  annual_debt_service: number;

  // Income
  monthly_gross_income: number;
  annual_gross_income: number;

  // Expenses
  monthly_utilities_total: number;
  monthly_opex_total: number;
  monthly_hoa: number;
  monthly_taxes: number;
  monthly_insurance: number;
  monthly_capex_reserve: number;
  monthly_vacancy_loss: number;
  monthly_lot_rent: number;  // mobile home only
  monthly_pmi_expense: number;
  total_monthly_opex: number;
  annual_opex: number;

  // Performance
  noi: number;  // annual
  monthly_cash_flow: number;
  annual_cash_flow: number;
  cap_rate: number;  // %
  dscr: number;
  cash_on_cash: number;  // %
  roi_year1: number;  // %
  breakeven_occupancy: number;  // %

  // Negotiation
  max_price_at_target_cap_rate: number;
  overprice: number;

  // ARV equity
  equity_at_purchase: number;

  // Decision
  decision: Decision;
  decision_reasons: string[];
  can_proceed: boolean;
}

export function computeFinancials(acq: Acquisition): FinancialAnalysis | null {
  const f = acq.financing;
  const u = acq.utilities;
  const o = acq.opex;

  const purchasePrice = Number(acq.negotiated_price ?? acq.asking_price ?? 0);
  if (!purchasePrice) return null;

  // Loan
  const downPct = Number(f?.down_payment_pct ?? 20) / 100;
  const downPayment = purchasePrice * downPct;
  const loanAmount = purchasePrice - downPayment;
  const rate = Number(f?.interest_rate ?? 0) / 100 / 12;
  const n = Number(f?.term_months ?? 360);
  const monthlyPI = (f?.loan_type === 'CASH' || !rate) ? 0
    : (loanAmount * rate * Math.pow(1 + rate, n)) / (Math.pow(1 + rate, n) - 1);
  const monthlyPMI = Number(f?.monthly_pmi ?? 0);

  // Closing / one-time costs
  const closingCosts = purchasePrice * (Number(acq.closing_costs_pct) / 100);
  const originationFee = loanAmount * (Number(f?.origination_fee_pct ?? 0) / 100);
  const sellerConcessions = Number(f?.seller_concessions ?? 0);
  const oneTimeCosts = Number(acq.inspection_cost ?? 0)
    + Number(acq.appraisal_cost ?? 0)
    + Number(acq.permit_costs ?? 0)
    + Number(acq.legal_costs ?? 0);

  // Mobile home setup
  const mh = acq.mobile_home_park;
  const mhSetup = acq.acquisition_type === 'MOBILE_HOME'
    ? Number(mh?.transport_cost ?? 0) + Number(mh?.installation_cost ?? 0) + Number(mh?.connection_costs ?? 0)
    : 0;
  const mhLotRent = acq.acquisition_type === 'MOBILE_HOME' ? Number(mh?.lot_rent_monthly ?? 0) : 0;

  const renovationCost = Number(acq.estimated_renovation_total ?? 0);
  const totalCapital = downPayment + closingCosts + originationFee - sellerConcessions + oneTimeCosts + renovationCost + mhSetup;

  // Income
  const rooms = Number(acq.potential_bedrooms ?? acq.current_bedrooms ?? 0);
  const rentPerRoom = Number(acq.expected_monthly_rent_per_room ?? 0);
  const vacancyRate = Number(o?.vacancy_rate_pct ?? 10) / 100;
  const occupancy = Number(acq.expected_occupancy_pct) / 100;
  const monthlyGross = rooms * rentPerRoom * occupancy;
  const monthlyVacancyLoss = monthlyGross * vacancyRate;
  const effectiveMonthlyIncome = monthlyGross - monthlyVacancyLoss;

  // Operating expenses
  const utilitiesTotal = u
    ? Number(u.water_monthly) + Number(u.electricity_monthly) + Number(u.gas_monthly)
      + Number(u.internet_monthly) + Number(u.trash_monthly) + Number(u.sewage_monthly)
    : 0;
  const opexTotal = o
    ? Number(o.landscaping_monthly) + Number(o.pest_control_monthly)
      + Number(o.cleaning_monthly) + Number(o.maintenance_monthly)
    : 0;
  const monthlyHOA = acq.has_hoa ? Number(acq.hoa_monthly ?? 0) : 0;
  const monthlyTaxes = Number(acq.annual_taxes ?? 0) / 12;
  const monthlyInsurance = Number(acq.annual_insurance_estimate ?? 0) / 12;
  const capexReservePct = Number(o?.capex_reserve_pct ?? 5) / 100;
  const monthlyCapexReserve = monthlyGross * capexReservePct;

  const totalMonthlyOpex = utilitiesTotal + opexTotal + monthlyHOA + monthlyTaxes
    + monthlyInsurance + monthlyCapexReserve + monthlyVacancyLoss + mhLotRent;
  const annualOpex = totalMonthlyOpex * 12;

  // Performance
  const annualNOI = (effectiveMonthlyIncome * 12) - annualOpex;
  const noi = annualNOI;
  const totalDebtService = (monthlyPI + monthlyPMI) * 12;
  const annualCashFlow = noi - totalDebtService;
  const capRate = (purchasePrice + renovationCost) > 0 ? (noi / (purchasePrice + renovationCost)) * 100 : 0;
  const dscr = totalDebtService > 0 ? noi / totalDebtService : Infinity;
  const cashOnCash = totalCapital > 0 ? (annualCashFlow / totalCapital) * 100 : 0;

  // Breakeven occupancy
  const maxRent = rooms * rentPerRoom * 12;
  const breakevenOcc = maxRent > 0 ? Math.min(((annualOpex + totalDebtService) / maxRent) * 100, 100) : 100;

  // ARV equity
  const arv = Number(acq.arv ?? 0);
  const equityAtPurchase = arv > 0 ? arv - (purchasePrice + renovationCost) : 0;

  // Negotiation: max price at 8% cap rate target (from underwriting)
  const targetCapRate = 0.08;
  const maxPriceAtTarget = noi > 0 ? Math.max(0, (noi / targetCapRate) - renovationCost) : 0;
  const overprice = Math.max(0, purchasePrice - maxPriceAtTarget);

  // Decision engine
  const blockingItems = Number(acq.blocks_purchase_count ?? acq.blocks_count ?? 0);
  const reasons: string[] = [];
  let decision: Decision;

  if (blockingItems > 0) {
    reasons.push(`${blockingItems} ítem(s) bloquean la compra`);
    decision = 'RECHAZAR';
  } else if (capRate < 4) {
    reasons.push(`Cap Rate de ${capRate.toFixed(1)}% está por debajo del mínimo aceptable (4%)`);
    decision = 'RECHAZAR';
  } else if (dscr < 0.8 && f?.loan_type !== 'CASH') {
    reasons.push(`DSCR de ${dscr.toFixed(2)} está por debajo del mínimo (0.80)`);
    decision = 'RECHAZAR';
  } else if (capRate >= 8 && (f?.loan_type === 'CASH' || dscr >= 1.20)) {
    reasons.push(`Cap Rate excelente: ${capRate.toFixed(1)}%`);
    if (dscr !== Infinity) reasons.push(`DSCR sólido: ${dscr.toFixed(2)}`);
    if (blockingItems === 0) reasons.push('Sin ítems bloqueantes de inspección');
    decision = 'COMPRAR';
  } else if (overprice > 0) {
    reasons.push(`Precio $${overprice.toLocaleString()} por encima del máximo recomendado`);
    reasons.push(`Precio máximo recomendado: $${maxPriceAtTarget.toLocaleString('en', { maximumFractionDigits: 0 })}`);
    decision = 'NEGOCIAR';
  } else {
    reasons.push(`Cap Rate de ${capRate.toFixed(1)}% — aceptable pero negociable`);
    decision = 'NEGOCIAR';
  }

  return {
    down_payment: downPayment,
    closing_costs: closingCosts + originationFee - sellerConcessions,
    one_time_costs: oneTimeCosts,
    renovation_cost: renovationCost,
    mh_setup_costs: mhSetup,
    total_capital_required: totalCapital,
    loan_amount: loanAmount,
    monthly_payment: monthlyPI,
    monthly_pmi: monthlyPMI,
    total_monthly_debt_service: monthlyPI + monthlyPMI,
    annual_debt_service: totalDebtService,
    monthly_gross_income: monthlyGross,
    annual_gross_income: monthlyGross * 12,
    monthly_utilities_total: utilitiesTotal,
    monthly_opex_total: opexTotal,
    monthly_hoa: monthlyHOA,
    monthly_taxes: monthlyTaxes,
    monthly_insurance: monthlyInsurance,
    monthly_capex_reserve: monthlyCapexReserve,
    monthly_vacancy_loss: monthlyVacancyLoss,
    monthly_lot_rent: mhLotRent,
    monthly_pmi_expense: monthlyPMI,
    total_monthly_opex: totalMonthlyOpex,
    annual_opex: annualOpex,
    noi,
    monthly_cash_flow: annualCashFlow / 12,
    annual_cash_flow: annualCashFlow,
    cap_rate: capRate,
    dscr,
    cash_on_cash: cashOnCash,
    roi_year1: cashOnCash,
    breakeven_occupancy: breakevenOcc,
    max_price_at_target_cap_rate: maxPriceAtTarget,
    overprice,
    equity_at_purchase: equityAtPurchase,
    decision,
    decision_reasons: reasons,
    can_proceed: decision !== 'RECHAZAR',
  };
}

// ─── Display helpers ──────────────────────────────────────────────────────────

export const ZONE_LABELS: Record<ZoneType, string> = {
  EXTERIOR: 'Exterior',
  ESTRUCTURA: 'Estructura',
  INTERIOR: 'Interior',
  COCINA: 'Cocina',
  BANO: 'Baño(s)',
  ELECTRICIDAD: 'Electricidad',
  PLOMERIA: 'Plomería',
  HVAC: 'HVAC / Climatización',
  GAS: 'Gas',
  SEGURIDAD: 'Seguridad',
  CONVERSION_COLIVING: 'Conversión Coliving',
  OTRO: 'Otro',
};

export const CONDITION_COLORS: Record<InspectionCondition, string> = {
  EXCELENTE: '#34C759',
  BUENO: '#30D158',
  REGULAR: '#FF9F0A',
  MALO: '#FF6B00',
  CRITICO: '#FF3B30',
};

export const DECISION_COLORS: Record<Decision, string> = {
  COMPRAR: '#34C759',
  NEGOCIAR: '#FF9F0A',
  RECHAZAR: '#FF3B30',
};

export const LOAN_LABELS: Record<LoanType, string> = {
  FHA: 'FHA (3.5% enganche)',
  CONVENTIONAL: 'Convencional',
  USDA: 'USDA (rural)',
  INVESTOR: 'Inversionista',
  CASH: 'Cash',
  SELLER_FINANCING: 'Financiamiento del vendedor',
};

export const STATUS_LABELS: Record<AcquisitionStatus, string> = {
  DRAFT: 'Borrador',
  ANALYZING: 'Analizando',
  OFFER_MADE: 'Oferta hecha',
  UNDER_CONTRACT: 'Bajo contrato',
  ACQUIRED: 'Adquirida',
  REJECTED: 'Rechazada',
  DISCARDED: 'Descartada',
};
