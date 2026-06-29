import { CrmService } from './crm.service';
import { CreateProspectDto } from './dto/create-prospect.dto';
import { ScheduleVisitDto, CompleteVisitDto } from './dto/schedule-visit.dto';
export declare class CrmController {
    private readonly crm;
    constructor(crm: CrmService);
    create(dto: CreateProspectDto): Promise<any>;
    list(status?: string): Promise<any[]>;
    findOne(id: string): Promise<any>;
    setStatus(id: string, status: string, reason?: string): Promise<any>;
    scheduleVisit(id: string, dto: ScheduleVisitDto): Promise<any>;
    completeVisit(id: string, dto: CompleteVisitDto): Promise<any>;
    referrals(id: string): Promise<any[]>;
    waitlist(): Promise<any[]>;
}
