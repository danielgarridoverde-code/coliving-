import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { CreateProspectDto } from './dto/create-prospect.dto';
import { ScheduleVisitDto, CompleteVisitDto } from './dto/schedule-visit.dto';
export declare class CrmService {
    private readonly db;
    private readonly tenant;
    private readonly bus;
    constructor(db: DatabaseService, tenant: TenantContext, bus: DomainEventBus);
    private actor;
    createProspect(dto: CreateProspectDto): Promise<any>;
    findProspect(id: string): Promise<any>;
    listProspects(status?: string): Promise<any[]>;
    /**
     * Status transitions. APPROVED/REJECTED publish events that the
     * vacancy pipeline and waitlist consume.
     */
    setProspectStatus(id: string, status: string, reason?: string): Promise<any>;
    scheduleVisit(prospectId: string, dto: ScheduleVisitDto): Promise<any>;
    completeVisit(visitId: string, dto: CompleteVisitDto): Promise<any>;
    listReferrals(residentId: string): Promise<any[]>;
    listWaitlist(): Promise<any[]>;
}
