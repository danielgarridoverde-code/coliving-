declare const ACCESS_TYPES: readonly ["LIBRE", "DIA", "HORA"];
export declare class UpdateAmenityDto {
    name?: string;
    description?: string;
    icon?: string;
    access_type?: typeof ACCESS_TYPES[number];
    opening_time?: string;
    closing_time?: string;
    deposit_required?: boolean;
    deposit_amount?: number;
    deposit_policy?: string;
    max_daily_bookings?: number;
    active?: boolean;
    sort_order?: number;
    shared_resource_id?: string;
}
export {};
