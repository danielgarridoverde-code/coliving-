import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
export declare class SharedResourcesService {
    private readonly db;
    private readonly tenant;
    private readonly bus;
    constructor(db: DatabaseService, tenant: TenantContext, bus: DomainEventBus);
    private actor;
    /** Resolves the calling RESIDENT's own residents.id, for ownership checks. */
    private ownResidentId;
    /** `uq_reservation_slot` enforces no-double-booking; unique violation -> 409. */
    createReservation(dto: CreateReservationDto): Promise<any>;
    /** Resident-initiated cancel (vs. admin release) — both update equity_scores. */
    cancelReservation(id: string, reason?: 'CANCELLED' | 'RELEASED' | 'NO_SHOW'): Promise<any>;
    getEquityScore(residentId: string): Promise<any[]>;
    listReservations(resourceId?: string): Promise<any[]>;
}
