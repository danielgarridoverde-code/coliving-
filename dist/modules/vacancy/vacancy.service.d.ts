import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
export declare class VacancyService {
    private readonly db;
    private readonly tenant;
    private readonly bus;
    constructor(db: DatabaseService, tenant: TenantContext, bus: DomainEventBus);
    list(status?: string, type?: string): Promise<any[]>;
    /**
     * "Vacancy Fill Pipeline" automation_rule: rank candidates from
     * prospects(APPROVED) + waitlist + referrals by score, publish
     * CandidateInvited for the top N. Called by the VacancyAvailable
     * listener and re-callable manually (e.g. expand_invite after 3d).
     */
    inviteCandidates(vacancyId: string, topN?: number): Promise<{
        vacancy_id: string;
        invited: number;
    }>;
    /**
     * Candidate accepts -> room is held for them while the contract is drafted.
     * Publishes RoomReserved (room status -> RESERVED), consumed by
     * coliving-leasing to generate the contract.
     */
    reserveRoom(vacancyId: string, prospectId: string): Promise<{
        vacancy_id: string;
        room_id: any;
        prospect_id: string;
    }>;
}
