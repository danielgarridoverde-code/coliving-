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
    getPropertyAnalytics(id: string): Promise<{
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
    getMonthDetail(id: string, yr: string, mo: string): Promise<{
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
    getRoomHistory(id: string): Promise<{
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
    listInventory(id: string): Promise<any[]>;
    addInventoryItem(id: string, dto: any): Promise<any>;
    updateInventoryItem(id: string, itemId: string, dto: any): Promise<any>;
    deleteInventoryItem(id: string, itemId: string): Promise<{
        ok: boolean;
    }>;
    listRoomEvents(id: string): Promise<any[]>;
    addRoomEvent(id: string, dto: any): Promise<any>;
    deleteRoomEvent(id: string, eventId: string): Promise<{
        ok: boolean;
    }>;
    createHistoricalContract(id: string, dto: {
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
