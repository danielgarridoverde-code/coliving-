export declare const TICKET_CATEGORIES: readonly ["TRASH", "BATHROOM", "KITCHEN_DIRTY", "KITCHEN_OCCUPIED", "HOT", "COLD", "DAMAGE_ROOM", "DAMAGE_COMMON", "OTHER"];
export declare const TICKET_STATUSES: readonly ["NEW", "IN_REVIEW", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED"];
export interface CreateTicketInput {
    property_id?: string;
    room_id?: string;
    place_id?: string;
    resident_id?: string;
    category: string;
    description?: string;
}
export interface CreateMaintenanceOrderInput {
    responsible?: string;
    cost?: number;
    scheduled_date?: string;
}
export declare const operationsApi: {
    listTickets: (status?: string, propertyId?: string) => any;
    createTicket: (input: CreateTicketInput) => any;
    setTicketStatus: (id: string, status: string) => any;
    listMaintenanceOrders: (status?: string) => any;
    createMaintenanceOrder: (ticketId: string, input: CreateMaintenanceOrderInput) => any;
    completeMaintenanceOrder: (id: string) => any;
};
