export interface CreatePropertyInput {
    name: string;
    address?: string;
    city?: string;
    state?: string;
    zip_code?: string;
    country?: string;
}
export interface UpdatePropertyInput extends Partial<CreatePropertyInput> {
    status?: string;
}
export interface CreateRoomInput {
    property_id: string;
    name: string;
    monthly_rent: number;
    deposit_amount: number;
    description?: string;
    sqm?: number;
    capacity?: number;
}
export interface UpdateRoomInput extends Partial<Omit<CreateRoomInput, 'property_id'>> {
    status?: string;
}
export declare const propertiesApi: {
    list: () => any;
    get: (id: string) => any;
    create: (input: CreatePropertyInput) => any;
    update: (id: string, input: UpdatePropertyInput) => any;
    listRooms: (propertyId?: string, status?: string) => any;
    getRoom: (id: string) => any;
    createRoom: (input: CreateRoomInput) => any;
    updateRoom: (id: string, input: UpdateRoomInput) => any;
    listSharedResources: (propertyId?: string) => any;
    listExclusiveResources: (roomId: string) => any;
    listPlaces: (propertyId?: string, placeType?: string) => any;
};
