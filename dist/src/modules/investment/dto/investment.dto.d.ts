export declare class CreateAcquisitionDto {
    property_id: string;
    acquisition_date: string;
    acquisition_price: number;
    closing_costs?: number;
    initial_renovation_cost?: number;
}
export declare class CreateCapexDto {
    property_id: string;
    room_id?: string;
    description: string;
    amount: number;
    entry_date: string;
    category: 'STRUCTURAL' | 'SYSTEMS' | 'FURNITURE' | 'APPLIANCES' | 'OTHER';
    depreciation_life_months?: number;
    financed_by?: string;
}
export declare class CreateFinancingDto {
    property_id: string;
    type: 'MORTGAGE' | 'HELOC' | 'PRIVATE' | 'SELLER_FINANCING' | 'REFI';
    principal_amount: number;
    interest_rate: number;
    term_months: number;
    start_date: string;
}
export declare class CreateValuationDto {
    property_id: string;
    valuation_date: string;
    value: number;
    source: 'APPRAISAL' | 'MARKET_ESTIMATE' | 'AVM' | 'MANUAL' | 'SALE_OFFER';
    notes?: string;
}
export declare class CreateSaleScenarioDto {
    property_id: string;
    scenario_date?: string;
    hypothetical_sale_price: number;
    selling_costs?: number;
    mortgage_payoff?: number;
    capital_gains_tax_estimate?: number;
}
