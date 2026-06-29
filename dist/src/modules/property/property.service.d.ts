import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
interface CreatePropertyDto {
    name: string;
    address?: string;
    city?: string;
    state?: string;
    zip_code?: string;
    country?: string;
}
interface CreateRoomDto {
    property_id: string;
    name: string;
    monthly_rent: number;
    deposit_amount: number;
    description?: string;
    sqm?: number;
    capacity?: number;
}
interface CreateSharedResourceDto {
    property_id: string;
    name: string;
    type: string;
    premium_windows?: unknown;
}
interface CreatePlaceDto {
    property_id: string;
    place_type: 'FACILITY' | 'COMMON_AREA' | 'OUTDOOR_AREA' | 'INFRASTRUCTURE_ZONE';
    name: string;
    description?: string;
    sqm?: number;
}
export declare class PropertyService {
    private readonly db;
    private readonly tenant;
    constructor(db: DatabaseService, tenant: TenantContext);
    getCompany(): Promise<any>;
    createProperty(dto: CreatePropertyDto): Promise<any>;
    listProperties(): Promise<any[]>;
    getProperty(id: string): Promise<any>;
    updateProperty(id: string, dto: Partial<CreatePropertyDto> & {
        status?: string;
    }): Promise<any>;
    createRoom(dto: CreateRoomDto): Promise<any>;
    listRooms(propertyId?: string, status?: string): Promise<any[]>;
    getRoom(id: string): Promise<any>;
    updateRoom(id: string, dto: Partial<CreateRoomDto> & {
        status?: string;
    }): Promise<any>;
    createSharedResource(dto: CreateSharedResourceDto): Promise<any>;
    listSharedResources(propertyId?: string): Promise<any[]>;
    createExclusiveResource(roomId: string, type: string): Promise<any>;
    listExclusiveResources(roomId: string): Promise<any[]>;
    createPlace(dto: CreatePlaceDto): Promise<any>;
    listPlaces(propertyId?: string, placeType?: string): Promise<any[]>;
}
export {};
