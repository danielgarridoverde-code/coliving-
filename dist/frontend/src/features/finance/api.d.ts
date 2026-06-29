import type { UpdateUnderwritingAssumptionsInput } from '@/types/finance';
export interface DateRangeFilters {
    from?: string;
    to?: string;
}
export interface CreateSaleScenarioInput {
    hypothetical_sale_price: number;
    selling_costs?: number;
    mortgage_payoff?: number;
    capital_gains_tax_estimate?: number;
    scenario_date?: string;
}
export interface CreateValuationInput {
    valuation_date: string;
    value: number;
    source: string;
    notes?: string;
}
export declare const CAPEX_CATEGORIES: readonly ["STRUCTURAL", "SYSTEMS", "FURNITURE", "APPLIANCES", "OTHER"];
export declare const FINANCING_TYPES: readonly ["MORTGAGE", "HELOC", "PRIVATE", "SELLER_FINANCING", "REFI"];
export declare const VALUATION_SOURCES: readonly ["APPRAISAL", "MARKET_ESTIMATE", "AVM", "MANUAL", "SALE_OFFER"];
export interface CreateAcquisitionInput {
    property_id: string;
    acquisition_date: string;
    acquisition_price: number;
    closing_costs?: number;
    initial_renovation_cost?: number;
}
export interface CreateCapexInput {
    property_id: string;
    room_id?: string;
    description: string;
    amount: number;
    entry_date: string;
    category: (typeof CAPEX_CATEGORIES)[number];
    depreciation_life_months?: number;
    financed_by?: string;
}
export interface CreateFinancingInput {
    property_id: string;
    type: (typeof FINANCING_TYPES)[number];
    principal_amount: number;
    interest_rate: number;
    term_months: number;
    start_date: string;
}
export declare const financeApi: {
    getPropertyReport: (propertyId: string, filters?: DateRangeFilters) => any;
    getRoomReport: (roomId: string, filters?: DateRangeFilters) => any;
    getPortfolioSnapshots: (filters?: DateRangeFilters) => any;
    getPortfolioLatest: () => any;
    getInsights: (status?: string) => any;
    setInsightStatus: (id: string, status: string) => any;
    getRecommendations: (status?: string) => any;
    applyRecommendation: (id: string) => any;
    getForecasts: (scopeId?: string, metric?: string) => any;
    getAcquisitions: () => any;
    createAcquisition: (input: CreateAcquisitionInput) => any;
    getCapex: (propertyId?: string) => any;
    createCapex: (input: CreateCapexInput) => any;
    getFinancing: (propertyId?: string) => any;
    createFinancing: (input: CreateFinancingInput) => any;
    getDebtService: (financingId: string) => any;
    getValuations: (propertyId: string) => any;
    createValuation: (propertyId: string, input: CreateValuationInput) => any;
    getSaleScenarios: (propertyId: string) => any;
    createSaleScenario: (propertyId: string, input: CreateSaleScenarioInput) => any;
    getUnderwritingAssumptions: () => any;
    updateUnderwritingAssumptions: (input: UpdateUnderwritingAssumptionsInput) => any;
    getCapacity: () => any;
};
