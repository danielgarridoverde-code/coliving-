import { PropertyService } from './property.service';
export declare class PropertyController {
    private readonly property;
    constructor(property: PropertyService);
    getCompany(): Promise<any>;
    createProperty(dto: any): Promise<any>;
    listProperties(): Promise<any[]>;
    getProperty(id: string): Promise<any>;
    updateProperty(id: string, dto: any): Promise<any>;
    createRoom(dto: any): Promise<any>;
    listRooms(propertyId?: string, status?: string): Promise<any[]>;
    getRoom(id: string): Promise<any>;
    updateRoom(id: string, dto: any): Promise<any>;
    createSharedResource(dto: any): Promise<any>;
    listSharedResources(propertyId?: string): Promise<any[]>;
    createExclusiveResource(id: string, type: string): Promise<any>;
    listExclusiveResources(id: string): Promise<any[]>;
    createPlace(dto: any): Promise<any>;
    listPlaces(propertyId?: string, placeType?: string): Promise<any[]>;
}
