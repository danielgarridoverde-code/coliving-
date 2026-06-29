export declare const reservationKeys: {
    all: (resourceId?: string) => readonly ["reservations", {
        readonly resourceId: string | undefined;
    }];
};
export declare function useReservations(resourceId?: string): any;
export declare function useCreateReservation(): any;
export declare function useCancelReservation(): any;
export declare function useEquityScore(residentId: string): any;
