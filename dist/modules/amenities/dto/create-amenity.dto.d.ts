declare const ACCESS_TYPES: readonly ["LIBRE", "DIA", "HORA"];
export declare class CreateAmenityDto {
    property_id: string;
    name: string;
    description?: string;
    icon?: string;
    access_type: typeof ACCESS_TYPES[number];
    opening_time?: string;
    closing_time?: string;
    deposit_required?: boolean;
    deposit_amount?: number;
    deposit_policy?: string;
    max_daily_bookings?: number;
    sort_order?: number;
    shared_resource_id?: string;
}
export {};
