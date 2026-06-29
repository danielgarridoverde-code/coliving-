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
interface CreateInventoryItemDto {
    category: string;
    name: string;
    condition?: string;
    quantity?: number;
    notes?: string;
    added_at?: string;
}
interface CreateRoomEventDto {
    event_type: string;
    description: string;
    event_date?: string;
    cost?: number;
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
    getRoomHistory(roomId: string): Promise<{
        contracts: any[];
        totalRevenue: number;
        revenueByYear: Record<string, number>;
        revenueByMonth: {
            year: number;
            month: number;
            amount: number;
            contract_id: string;
        }[];
        totalMonthsOccupied: any;
        totalContracts: number;
    }>;
    listInventory(roomId: string): Promise<any[]>;
    addInventoryItem(roomId: string, dto: CreateInventoryItemDto): Promise<any>;
    updateInventoryItem(roomId: string, itemId: string, dto: Partial<CreateInventoryItemDto>): Promise<any>;
    deleteInventoryItem(roomId: string, itemId: string): Promise<{
        ok: boolean;
    }>;
    listRoomEvents(roomId: string): Promise<any[]>;
    addRoomEvent(roomId: string, dto: CreateRoomEventDto): Promise<any>;
    deleteRoomEvent(roomId: string, eventId: string): Promise<{
        ok: boolean;
    }>;
    getPropertyAnalytics(propertyId: string): Promise<{
        totalRevenue: number;
        totalExpenses: number;
        netIncome: number;
        mrr: number;
        firstContractDate: string;
        totalRooms: number;
        byMonth: {
            net: number;
            occupancyPct: number;
            yr: number;
            mo: number;
            revenue: number;
            expenses: number;
            occupied: number;
        }[];
        byYear: {
            year: number;
            revenue: number;
            expenses: number;
            net: number;
            occupancyAvg: number;
        }[];
    }>;
    getMonthDetail(propertyId: string, yr: number, mo: number): Promise<{
        yr: number;
        mo: number;
        payments: {
            id: string;
            amount: number;
            payment_date: string;
            status: string;
            method: string;
            contract_number: string;
            room_name: string;
            resident: string;
        }[];
        expenses: {
            id: string;
            vendor: string;
            amount: number;
            category: string;
            expense_date: string;
        }[];
        occupancy: {
            contract_id: string;
            resident_id: string;
            room_name: string;
            contract_number: string;
            status: string;
            start_date: string;
            end_date: string | null;
            monthly_rent: number;
            resident: string;
        }[];
        tickets: {
            id: string;
            title: string;
            category: string;
            status: string;
            priority: string;
            created_at: string;
            room_name: string;
        }[];
    }>;
    createHistoricalContract(roomId: string, dto: {
        first_name: string;
        last_name: string;
        start_date: string;
        end_date: string;
        monthly_rent: number;
    }): Promise<Record<string, unknown>>;
    deleteRoomContract(roomId: string, contractId: string): Promise<{
        ok: boolean;
    }>;
}
export {};
