export declare const operationsKeys: {
    tickets: (status?: string, propertyId?: string) => readonly ["tickets", {
        readonly status: string | undefined;
        readonly propertyId: string | undefined;
    }];
    maintenanceOrders: (status?: string) => readonly ["maintenance-orders", {
        readonly status: string | undefined;
    }];
};
export declare function useTickets(status?: string, propertyId?: string): any;
export declare function useCreateTicket(): any;
export declare function useSetTicketStatus(): any;
export declare function useMaintenanceOrders(status?: string): any;
export declare function useCreateMaintenanceOrder(): any;
export declare function useCompleteMaintenanceOrder(): any;
