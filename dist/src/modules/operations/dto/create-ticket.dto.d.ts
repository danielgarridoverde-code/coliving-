export declare class CreateTicketDto {
    property_id: string;
    room_id?: string;
    place_id?: string;
    resident_id?: string;
    category: 'TRASH' | 'BATHROOM' | 'KITCHEN_DIRTY' | 'KITCHEN_OCCUPIED' | 'HOT' | 'COLD' | 'DAMAGE_ROOM' | 'DAMAGE_COMMON' | 'OTHER';
    description?: string;
}
