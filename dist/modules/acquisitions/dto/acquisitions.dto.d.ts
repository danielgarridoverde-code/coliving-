export declare class CreateAcquisitionDto {
    name: string;
    acquisition_type?: string;
    address?: string;
    city?: string;
    state_region?: string;
    zip?: string;
    asking_price?: number;
    negotiated_price?: number;
    notes?: string;
}
export declare class UpdateAcquisitionDto {
    name?: string;
    acquisition_type?: string;
    status?: string;
    decision?: string;
    decision_reason?: string;
    address?: string;
    city?: string;
    state_region?: string;
    zip?: string;
    year_built?: number;
    lot_size_sqft?: number;
    built_area_sqft?: number;
    current_bedrooms?: number;
    current_bathrooms?: number;
    has_garage?: boolean;
    has_basement?: boolean;
    has_hoa?: boolean;
    hoa_monthly?: number;
    annual_taxes?: number;
    annual_insurance_estimate?: number;
    asking_price?: number;
    negotiated_price?: number;
    arv?: number;
    closing_costs_pct?: number;
    inspection_cost?: number;
    appraisal_cost?: number;
    permit_costs?: number;
    legal_costs?: number;
    potential_bedrooms?: number;
    potential_bathrooms?: number;
    convertible_spaces?: Array<{
        space: string;
        converts_to: string;
    }>;
    expected_monthly_rent_per_room?: number;
    expected_occupancy_pct?: number;
    notes?: string;
}
export declare class UpsertFinancingDto {
    loan_type?: string;
    down_payment_pct?: number;
    interest_rate?: number;
    term_months?: number;
    monthly_pmi?: number;
    origination_fee_pct?: number;
    seller_concessions?: number;
    notes?: string;
}
export declare class UpsertUtilitiesDto {
    water_monthly?: number;
    electricity_monthly?: number;
    gas_monthly?: number;
    internet_monthly?: number;
    trash_monthly?: number;
    sewage_monthly?: number;
    notes?: string;
}
export declare class UpsertOpexDto {
    landscaping_monthly?: number;
    pest_control_monthly?: number;
    cleaning_monthly?: number;
    maintenance_monthly?: number;
    capex_reserve_pct?: number;
    vacancy_rate_pct?: number;
    appreciation_annual_pct?: number;
    holding_years?: number;
    notes?: string;
}
export declare class UpsertMobileHomeParkDto {
    park_name?: string;
    park_address?: string;
    lot_rent_monthly?: number;
    deposit_required?: number;
    annual_lot_rent_increase_pct?: number;
    age_restriction_min?: number;
    approval_requirements?: string;
    park_restrictions?: string;
    transport_cost?: number;
    installation_cost?: number;
    connection_costs?: number;
    notes?: string;
}
export declare class CreateInspectionZoneDto {
    zone_type: string;
    zone_label?: string;
    sort_order?: number;
}
export declare class CreateInspectionItemDto {
    element: string;
    condition?: string;
    severity?: string;
    blocks_purchase?: boolean;
    description?: string;
    photo_urls?: string[];
    estimated_cost?: number;
    catalog_item_id?: string;
    notes?: string;
    sort_order?: number;
}
export declare class UpdateInspectionItemDto {
    element?: string;
    condition?: string;
    severity?: string;
    blocks_purchase?: boolean;
    description?: string;
    photo_urls?: string[];
    estimated_cost?: number;
    catalog_item_id?: string;
    notes?: string;
}
export declare class CreateContractorDto {
    name: string;
    specialty?: string;
    email?: string;
    phone?: string;
    website?: string;
    notes?: string;
}
export declare class UpdateContractorDto {
    name?: string;
    specialty?: string;
    email?: string;
    phone?: string;
    website?: string;
    notes?: string;
    active?: boolean;
}
export declare class QuoteItemDto {
    description: string;
    quantity: number;
    unit: string;
    unit_price: number;
    notes?: string;
    sort_order?: number;
}
export declare class CreateQuoteRequestDto {
    contractor_id: string;
    message?: string;
    photo_urls?: string[];
    inspection_item_ids?: string[];
}
export declare class UpdateQuoteRequestDto {
    status?: string;
    message?: string;
    photo_urls?: string[];
    total_quoted?: number;
    notes?: string;
    items?: QuoteItemDto[];
}
export declare class UpsertLearningDto {
    projected_roi?: number;
    projected_cap_rate?: number;
    projected_renovation_cost?: number;
    projected_monthly_cashflow?: number;
    projected_dscr?: number;
    actual_roi?: number;
    actual_cap_rate?: number;
    actual_renovation_cost?: number;
    actual_monthly_cashflow?: number;
    actual_dscr?: number;
    inspector_name?: string;
    inspection_date?: string;
    notes?: string;
}
