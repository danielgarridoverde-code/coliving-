declare const TICKET_CATEGORIES: readonly ["TRASH", "BATHROOM", "KITCHEN_DIRTY", "KITCHEN_OCCUPIED", "HOT", "COLD", "DAMAGE_ROOM", "DAMAGE_COMMON", "OTHER"];
export declare class CreateTicketDto {
    property_id?: string;
    room_id?: string;
    place_id?: string;
    resident_id?: string;
    category: typeof TICKET_CATEGORIES[number];
    description?: string;
}
export {};
