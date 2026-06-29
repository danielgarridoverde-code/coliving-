import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
export declare class VisitsService {
    private readonly db;
    private readonly tenant;
    private readonly bus;
    constructor(db: DatabaseService, tenant: TenantContext, bus: DomainEventBus);
    private actor;
    /** Resolves the calling RESIDENT's own residents.id, for ownership checks. */
    private ownResidentId;
    register(residentId: string, dto: {
        visitor_name: string;
        phone?: string;
        vehicle?: string;
        plate?: string;
        scheduled_at: string;
    }): Promise<any>;
    checkIn(visitId: string): Promise<any>;
    checkOut(visitId: string): Promise<any>;
    listForResident(residentId: string): Promise<any[]>;
    listAll(date?: string, status?: string): Promise<any[]>;
}
