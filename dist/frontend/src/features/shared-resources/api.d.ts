export declare const RESERVATION_STATUSES: readonly ["RESERVED", "ACTIVE", "COMPLETED", "CANCELLED", "EXPIRED", "NO_SHOW"];
export interface CreateReservationInput {
    resource_id: string;
    resident_id?: string;
    start_time: string;
    end_time: string;
    is_premium?: boolean;
}
export declare const sharedResourcesApi: {
    listReservations: (resourceId?: string) => any;
    createReservation: (input: CreateReservationInput) => any;
    cancelReservation: (id: string, reason?: "CANCELLED" | "RELEASED" | "NO_SHOW") => any;
    getEquityScore: (residentId: string) => any;
};
