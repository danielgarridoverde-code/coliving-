export interface CatalogItem {
  id: string;
  company_id: string;
  category: string;
  item_code: string;
  description: string;
  unit: string;
  unit_price: number;
  notes: string | null;
  active: boolean;
  sort_order: number;
  created_at: string;
}

export interface LineItem {
  id: string;
  evaluation_id: string;
  catalog_item_id: string | null;
  category: string;
  description: string;
  unit: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  notes: string | null;
  sort_order: number;
  created_at: string;
}

export interface PropertyEvaluation {
  id: string;
  company_id: string;
  name: string;
  address: string | null;
  city: string | null;
  asking_price: number | null;
  negotiated_price: number | null;
  closing_costs_pct: number;
  num_rooms: number;
  sqm_total: number | null;
  expected_monthly_rent_per_room: number | null;
  expected_occupancy_pct: number;
  monthly_opex_estimate: number;
  notes: string | null;
  status: 'DRAFT' | 'VIABLE' | 'NOT_VIABLE' | 'ACQUIRED' | 'DISCARDED';
  created_at: string;
  updated_at: string;
  renovation_cost?: number;   // from list query aggregate
  line_items?: LineItem[];    // from detail query
}

export interface EvaluationROI {
  purchase_price: number;
  renovation_cost: number;
  closing_costs: number;
  total_investment: number;
  monthly_gross_income: number;
  annual_gross_income: number;
  annual_opex: number;
  annual_noi: number;
  cap_rate: number;           // %
  payback_years: number;
  monthly_cash_flow: number;
  verdict: 'EXCELENTE' | 'BUENO' | 'ACEPTABLE' | 'MALO';
  verdict_color: string;
}

/** Compute ROI from an evaluation + renovation cost. */
export function computeROI(ev: PropertyEvaluation, renovationCost: number): EvaluationROI | null {
  // Coerce to number — Postgres returns numerics as strings
  const purchasePrice = Number(ev.negotiated_price ?? ev.asking_price ?? 0);
  const rentPerRoom = Number(ev.expected_monthly_rent_per_room ?? 0);
  if (!purchasePrice || !rentPerRoom) return null;

  const closingCosts = purchasePrice * (Number(ev.closing_costs_pct) / 100);
  const totalInvestment = purchasePrice + renovationCost + closingCosts;

  const occupancy = Number(ev.expected_occupancy_pct) / 100;
  const monthlyGross = Number(ev.num_rooms) * rentPerRoom * occupancy;
  const annualGross = monthlyGross * 12;
  const annualOpex = Number(ev.monthly_opex_estimate || 0) * 12;
  const annualNOI = annualGross - annualOpex;
  const capRate = totalInvestment > 0 ? (annualNOI / totalInvestment) * 100 : 0;
  const paybackYears = annualNOI > 0 ? totalInvestment / annualNOI : Infinity;
  const monthlyCashFlow = annualNOI / 12;

  let verdict: EvaluationROI['verdict'];
  let verdictColor: string;
  if (capRate >= 10)       { verdict = 'EXCELENTE'; verdictColor = '#34C759'; }
  else if (capRate >= 7)   { verdict = 'BUENO';     verdictColor = '#30D158'; }
  else if (capRate >= 4.5) { verdict = 'ACEPTABLE'; verdictColor = '#FF9F0A'; }
  else                     { verdict = 'MALO';       verdictColor = '#FF3B30'; }

  return {
    purchase_price: purchasePrice,
    renovation_cost: renovationCost,
    closing_costs: closingCosts,
    total_investment: totalInvestment,
    monthly_gross_income: monthlyGross,
    annual_gross_income: annualGross,
    annual_opex: annualOpex,
    annual_noi: annualNOI,
    cap_rate: capRate,
    payback_years: paybackYears,
    monthly_cash_flow: monthlyCashFlow,
    verdict,
    verdict_color: verdictColor,
  };
}
