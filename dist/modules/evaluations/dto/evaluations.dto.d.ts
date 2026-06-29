export declare class CreateEvaluationDto {
    name: string;
    address?: string;
    city?: string;
    asking_price?: number;
    negotiated_price?: number;
    closing_costs_pct?: number;
    num_rooms: number;
    sqm_total?: number;
    expected_monthly_rent_per_room?: number;
    expected_occupancy_pct?: number;
    monthly_opex_estimate?: number;
    notes?: string;
}
export declare class UpdateEvaluationDto {
    name?: string;
    address?: string;
    city?: string;
    asking_price?: number;
    negotiated_price?: number;
    closing_costs_pct?: number;
    num_rooms?: number;
    sqm_total?: number;
    expected_monthly_rent_per_room?: number;
    expected_occupancy_pct?: number;
    monthly_opex_estimate?: number;
    notes?: string;
    status?: string;
}
export declare class LineItemDto {
    catalog_item_id?: string;
    category: string;
    description: string;
    unit: string;
    unit_price: number;
    quantity: number;
    notes?: string;
    sort_order?: number;
}
export declare class SaveLineItemsDto {
    items: LineItemDto[];
}
export declare class UpdateCatalogItemDto {
    unit_price?: number;
    notes?: string;
    active?: boolean;
}
